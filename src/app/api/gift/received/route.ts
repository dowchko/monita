import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const receivedId = Number(req.nextUrl.searchParams.get("receivedId"));

    if (!Number.isInteger(receivedId) || receivedId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "receivedId буруу байна.",
        },
        { status: 400 },
      );
    }

    const gifts = await prisma.gift.findMany({
      where: {
        received: receivedId,
      },
      select: {
        id: true,
        allowGift: true,
        description: true,
        days: true,
        imageURL: true,
        openedAt: true,
        receivedAt: true,
        createdAt: true,
      },
      orderBy: {
        days: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      total: gifts.length,
      data: gifts.map((gift: any) => ({
        ...gift,
        description: gift.openedAt ? gift.description : null,
        imageURL: gift.openedAt ? gift.imageURL : null,
      })),
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Бэлгийн жагсаалт авахад алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}
