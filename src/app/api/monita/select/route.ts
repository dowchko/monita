import { NextResponse, NextRequest } from "next/server";
import SelectMonita from "@/lib/serive/selectMonita";

export async function POST(req: NextRequest) {
  try {
    const { senderId } = await req.json();

    if (!Number.isInteger(Number(senderId)) || Number(senderId) <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "senderId буруу байна.",
        },
        { status: 400 },
      );
    }

    const monita = await SelectMonita(Number(senderId));

    return NextResponse.json(monita, {
      status: 200,
    });
  } catch (error) {
    console.error("SelectMonita error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Monita сугалахад алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}
