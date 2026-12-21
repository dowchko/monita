import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

function dateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Ulaanbaatar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export async function GET() {
  try {
    const duration = await prisma.monitaDuration.findFirst({
      orderBy: { id: "desc" },
    });

    if (!duration) {
      return NextResponse.json(
        { success: false, message: "Monita эхлээгүй байна." },
        { status: 404 },
      );
    }

    const startDate = dateKey(duration.startDate);
    const endDate = dateKey(duration.endDate);
    const today = dateKey(new Date());

    const DAY_MS = 86400000;

    const days =
      Math.round((Date.parse(endDate) - Date.parse(startDate)) / DAY_MS) + 1;

    const currentDay = Math.min(
      days + 1,
      Math.max(
        0,
        Math.round((Date.parse(today) - Date.parse(startDate)) / DAY_MS) + 1,
      ),
    );

    return NextResponse.json({
      success: true,
      data: {
        days,
        currentDay,
        startDate,
        endDate,
      },
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Серверийн алдаа." },
      { status: 500 },
    );
  }
}
