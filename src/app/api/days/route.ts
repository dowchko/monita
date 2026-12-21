import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const duration = await prisma.monitaDuration.findFirst({
      orderBy: { id: "desc" },
    });

    if (!duration) {
      return NextResponse.json(
        {
          success: false,
          message: "Monita эхлээгүй байна.",
        },
        { status: 404 },
      );
    }

    const startDate = duration.startDate.toISOString().slice(0, 10);
    const endDate = duration.endDate.toISOString().slice(0, 10);

    const start = new Date(startDate);
    const end = new Date(endDate);

    const MS_PER_DAY = 24 * 60 * 60 * 1000;

    const days = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;

    return NextResponse.json({
      success: true,
      data: {
        id: duration.id,
        startDate,
        endDate,
        days,
      },
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}
