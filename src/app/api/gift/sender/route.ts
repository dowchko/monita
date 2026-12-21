import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import GiftDay from "@/lib/serive/giftDay";
import SaveGiftImage from "@/lib/serive/saveGiftImage";
import { unlink } from "node:fs/promises";
import { getToken } from "next-auth/jwt";

export async function POST(req: NextRequest) {
  let savedFilePath: string | null = null;

  try {
    const formData = await req.formData();

    const sender = Number(formData.get("senderId"));
    const received = Number(formData.get("receivedId"));
    const description = String(formData.get("description") ?? "");
    const image = formData.get("image");

    // Мэдээлэл шалгах
    if (
      !Number.isInteger(sender) ||
      !Number.isInteger(received) ||
      sender <= 0 ||
      received <= 0 ||
      !description.trim() ||
      !(image instanceof File) ||
      image.size === 0 ||
      image.size > 5 * 1024 * 1024
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Мэдээлэл эсвэл зураг буруу байна.",
        },
        { status: 400 },
      );
    }

    // Monita шалгах
    const monita = await prisma.monita.findUnique({
      where: { senderId: sender },
    });

    if (!monita || monita.receivedId !== received) {
      return NextResponse.json(
        {
          success: false,
          message: "Таны сугалсан Monita биш байна.",
        },
        { status: 403 },
      );
    }

    // Өдөр тооцоолох
    const days = await GiftDay();

    if (days === null) {
      return NextResponse.json(
        {
          success: false,
          message: "Бэлэг илгээх хугацаа биш байна.",
        },
        { status: 400 },
      );
    }

    // Өмнө илгээсэн эсэх
    const existing = await prisma.gift.findFirst({
      where: { sender, days },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "Өнөөдрийн бэлгээ илгээсэн байна.",
        },
        { status: 409 },
      );
    }

    // Зураг хадгалах service
    const saved = await SaveGiftImage(image);
    savedFilePath = saved.filePath;
    const { filePath, imageURL } = await SaveGiftImage(image);
    // Database insert
    const gift = await prisma.gift.create({
      data: {
        sender,
        received,
        allowGift: true,
        description: description.trim(),
        days,
        imageURL,
        openedAt: null,
        receivedAt: null,
        createdAt: new Date(),
      },
    });

    // Insert амжилттай болсон тул файл устгахгүй
    savedFilePath = null;

    return NextResponse.json(
      {
        success: true,
        message: "Бэлэг амжилттай илгээлээ.",
        data: gift,
      },
      { status: 201 },
    );
  } catch (error) {
    // Insert амжилтгүй бол хадгалсан зургийг устгана
    if (savedFilePath) {
      await unlink(savedFilePath).catch(console.error);
    }

    console.error(error);

    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;

    if (code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message: "Өнөөдрийн бэлгээ илгээсэн байна.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Бэлэг илгээхэд алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const senderId = Number(token?.id);

    if (!token || token.error || !Number.isInteger(senderId) || senderId <= 0) {
      return NextResponse.json(
        { success: false, message: "Нэвтэрнэ үү." },
        { status: 401 },
      );
    }

    const monita = await prisma.monita.findUnique({
      where: { senderId },
      include: {
        received: {
          select: {
            id: true,
            firsname: true,
            lastname: true,
          },
        },
      },
    });

    const gifts = await prisma.gift.findMany({
      where: {
        sender: senderId,
      },
      orderBy: {
        days: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        senderId,

        monita: monita
          ? {
              id: monita.received.id,
              firstname: monita.received.firsname,
              lastname: monita.received.lastname,
            }
          : null,

        gifts: gifts.map((gift) => ({
          id: gift.id,
          day: gift.days,
          description: gift.description,
          imageUrl: gift.imageURL,
          sentAt: gift.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("Gift list error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Бэлгийн жагсаалт авахад алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}
