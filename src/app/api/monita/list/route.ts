import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {

    const [sentGifts, receivedGifts] = await Promise.all([
      prisma.gift.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),

      prisma.gift.findMany({
        where: {
          OR: [
            { allowGift: true },
            { openedAt: { not: null } },
            { receivedAt: { not: null } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

   
    const ids = [
      ...new Set(
        [...sentGifts, ...receivedGifts].flatMap((gift) => [
          gift.sender,
          gift.received,
        ]),
      ),
    ];


    const users = await prisma.users.findMany({
      where: {
        id: { in: ids },
      },
      select: {
        id: true,
        firsname: true,
        lastname: true,
      },
    });

    const userMap = new Map(
      users.map((user) => [
        user.id,
        `${user.lastname} ${user.firsname}`.trim(),
      ]),
    );

    const formatTime = (date: Date) =>
      date.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Ulaanbaatar",
      });

    const sent = sentGifts.map((gift) => ({
      id: `G-${gift.id}`,
      from: userMap.get(gift.sender) ?? "Unknown",
      to: userMap.get(gift.received) ?? "Unknown",
      item: gift.description,
      time: formatTime(gift.createdAt),
      status: gift.receivedAt ? "Delivered" : "Pending",
      day: gift.days,
    }));

    const received = receivedGifts.map((gift) => ({
      id: `G-${gift.id}`,
      from: userMap.get(gift.sender) ?? "Unknown",
      to: userMap.get(gift.received) ?? "Unknown",
      item: gift.description,
      time: formatTime(gift.createdAt),
      status: gift.openedAt ? "Opened" : "Not opened",
      day: gift.days,
    }));

    return NextResponse.json(
      {
        success: true,
        data: {
          sent,
          received,
        },
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("Dashboard gifts error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Мэдээлэл авахад алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}
