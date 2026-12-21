import { NextResponse, NextRequest } from "next/server";
import SelectMonita from "@/lib/serive/selectMonita";
import { getToken } from "next-auth/jwt";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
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

  const result = await prisma.monita.findUnique({
    where: { senderId },
    include: {
      received: {
        select: {
          id: true,
          firsname: true,
          lastname: true,
          deparmentName: true,
          jobName: true,
        },
      },
    },
  });

  return NextResponse.json({
    success: true,
    data: result?.received ?? null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const senderId = Number(token?.id);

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
