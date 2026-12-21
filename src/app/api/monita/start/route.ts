import { NextResponse, NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { startSms } from "@/lib/serive/monita";

export async function POST(req: NextRequest) {
  try {
    const { start_date, end_date } = await req.json();

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (
      !start_date ||
      !end_date ||
      isNaN(startDate.getTime()) ||
      isNaN(endDate.getTime()) ||
      startDate > endDate
    ) {
      return NextResponse.json(
        { message: "Огноогоо зөв оруулна уу." },
        { status: 400 },
      );
    }

    const start = await prisma.monitaDuration.create({
      data: {
        startDate: startDate,
        endDate: endDate,
      },
    });
    const startmonita = await startSms();

    return NextResponse.json(
      {
        message: "Monita амжилттай эхэллээ.",
        duration: start,
        sms: startmonita,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json({ message: "Алдаа гарлаа." }, { status: 500 });
  }
}
