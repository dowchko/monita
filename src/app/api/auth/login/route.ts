import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req: NextRequest) {
  try {
    const { mobile, password } = await req.json();
    console.log("123", mobile);
    // 1. Оролтын мэдээлэл шалгах
    if (
      typeof mobile !== "string" ||
      typeof password !== "string" ||
      !mobile.trim() ||
      !password
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Утасны дугаар эсвэл нууц үг байхгүй байна.",
        },
        { status: 400 },
      );
    }

    // 2. Хэрэглэгч хайх
    const user = await prisma.users.findFirst({
      where: {
        phoneNumber: mobile.trim(),
        isActive: "true",
      },
    });

    // 3. Нууц үг шалгах
    if (
      !user?.passwordHash ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Утасны дугаар эсвэл нууц үг буруу байна.",
        },
        { status: 401 },
      );
    }

    // 4. JWT тохиргоо шалгах
    const jwtSecret = process.env.JWT_SECRET;
    const refreshSecret = process.env.REFRESH_SECRET;

    if (!jwtSecret || !refreshSecret || jwtSecret === refreshSecret) {
      throw new Error("JWT тохиргоо буруу байна.");
    }

    // 5. Access Token үүсгэх
    const accessToken = jwt.sign(
      {
        id: user.id,
        mobile: user.phoneNumber,
        role: user.role,
      },
      jwtSecret,
      {
        algorithm: "HS256",
        subject: String(user.id),
        expiresIn: "4h",
      },
    );

    // 6. Refresh Token үүсгэх
    const refreshToken = jwt.sign(
      {
        id: user.id,
        type: "refresh",
      },
      refreshSecret,
      {
        algorithm: "HS256",
        subject: String(user.id),
        expiresIn: "7d",
      },
    );

    // 7. NextAuth-д мэдээлэл буцаах
    return NextResponse.json(
      {
        success: true,
        message: "Амжилттай нэвтэрлээ.",
        data: {
          id: user.id,
          mobile: user.phoneNumber,
          firstname: user.firsname,
          lastname: user.lastname,
          role: user.role,
          accessToken,
          refreshToken,
          accessTokenExpires: Date.now() + 4 * 60 * 60 * 1000,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Серверийн алдаа.",
      },
      { status: 500 },
    );
  }
}
