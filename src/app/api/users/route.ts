import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.users.findMany({
      select: {
        id: true,
        firsname: true,
        lastname: true,
        deparmentName: true,
        jobName: true,
        gender: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        isSelected: true,
        smsStatus: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(
      {
        success: true,
        total: users.length,
        data: users,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Get users error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Хэрэглэгчдийн мэдээлэл авахад алдаа гарлаа.",
      },
      { status: 500 },
    );
  }
}

