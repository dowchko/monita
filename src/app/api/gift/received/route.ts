import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import prisma from "@/lib/prisma";

const giftSelect = {
  id: true,
  days: true,
  allowGift: true,
  imageURL: true,
  description: true,
  createdAt: true,
  openedAt: true,
  receivedAt: true,
} as const;

type GiftRow = {
  id: number;
  days: number;
  allowGift: boolean;
  imageURL: string | null;
  description: string | null;
  createdAt: Date;
  openedAt: Date | null;
  receivedAt: Date | null;
};

function publicGift(gift: GiftRow) {
  return {
    id: gift.id,
    day: gift.days,
    allowGift: gift.allowGift,
    // Keep the surprise private until opened; never return sender ID.
    imageUrl: gift.openedAt ? gift.imageURL : null,
    description: gift.openedAt ? gift.description : null,
    sentAt: gift.createdAt.toISOString(),
    openedAt: gift.openedAt?.toISOString() ?? null,
    receivedAt: gift.receivedAt?.toISOString() ?? null,
  };
}

function failure(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

async function recipientId(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });
  const id = Number(token?.id);
  return token && !token.error && Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

export async function GET(req: NextRequest) {
  try {
    const received = await recipientId(req);
    if (received === null) return failure("Нэвтэрнэ үү.", 401);

    const gifts = await prisma.gift.findMany({
      where: { received },
      orderBy: [{ days: "asc" }, { id: "asc" }],
      select: giftSelect,
    });

    return NextResponse.json(
      { success: true, data: { gifts: gifts.map(publicGift) } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Received gifts GET:", error);
    return failure("Бэлгийн жагсаалт авахад алдаа гарлаа.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const received = await recipientId(req);
    if (received === null) return failure("Нэвтэрнэ үү.", 401);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return failure("Хүсэлтийн мэдээлэл буруу байна.", 400);
    }

    const giftId = Number(body.giftId);
    const action = body.action;

    if (
      !Number.isSafeInteger(giftId) ||
      giftId <= 0 ||
      (action !== "open" && action !== "receive")
    ) {
      return failure("Хүсэлтийн мэдээлэл буруу байна.", 400);
    }

    const current = await prisma.gift.findFirst({
      where: { id: giftId, received },
      select: giftSelect,
    });

    if (!current) return failure("Бэлэг олдсонгүй.", 404);
    if (!current.allowGift) {
      return failure(
        "Бэлэг хүлээн авах зөвшөөрөл хараахан идэвхжээгүй байна.",
        403,
      );
    }
    if (action === "receive" && !current.openedAt) {
      return failure("Эхлээд бэлгээ нээнэ үү.", 409);
    }

    // Conditional updates make repeated requests safe and preserve first timestamps.
    if (action === "open") {
      await prisma.gift.updateMany({
        where: { id: giftId, received, allowGift: true, openedAt: null },
        data: { openedAt: new Date() },
      });
    } else {
      await prisma.gift.updateMany({
        where: {
          id: giftId,
          received,
          allowGift: true,
          openedAt: { not: null },
          receivedAt: null,
        },
        data: { receivedAt: new Date() },
      });
    }

    const updated = await prisma.gift.findFirst({
      where: { id: giftId, received },
      select: giftSelect,
    });

    if (!updated) return failure("Бэлэг олдсонгүй.", 404);
    if (
      (action === "open" && !updated.openedAt) ||
      (action === "receive" && !updated.receivedAt)
    ) {
      return failure(
        "Бэлгийн төлөв өөрчлөгдсөн байна. Дахин шинэчилнэ үү.",
        409,
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: action === "open" ? "Бэлэг нээгдлээ." : "Бэлэг хүлээн авлаа.",
        data: publicGift(updated),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Received gifts POST:", error);
    return failure("Бэлгийн төлөв шинэчлэхэд алдаа гарлаа.", 500);
  }
}
