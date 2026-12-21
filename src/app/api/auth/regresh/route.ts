import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { refreshToken } = await req.json();

    const refreshSecret = process.env.REFRESH_SECRET;
    const jwtSecret = process.env.JWT_SECRET;

    if (!refreshSecret || !jwtSecret || refreshSecret === jwtSecret) {
      throw new Error("JWT secret тохиргоо буруу байна.");
    }

    if (typeof refreshToken !== "string" || !refreshToken) {
      return NextResponse.json(
        {
          success: false,
          message: "Refresh token байхгүй байна.",
        },
        { status: 400 },
      );
    }

    const decoded = jwt.verify(refreshToken, refreshSecret, {
      algorithms: ["HS256"],
    }) as jwt.JwtPayload;

    if (decoded.type !== "refresh") {
      return NextResponse.json(
        {
          success: false,
          message: "Refresh token буруу байна.",
        },
        { status: 401 },
      );
    }

    const userId = Number(decoded.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        { success: false, message: "Token буруу байна." },
        { status: 401 },
      );
    }

    const user = await prisma.users.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user || user.isActive !== "true") {
      return NextResponse.json(
        { success: false, message: "Нэвтрэх эрхгүй байна." },
        { status: 401 },
      );
    }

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

    return NextResponse.json({
      success: true,
      data: {
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    console.error("Refresh token error:", error);

    const invalidToken = error instanceof jwt.JsonWebTokenError;

    return NextResponse.json(
      {
        success: false,
        message: invalidToken
          ? "Refresh token хүчингүй байна."
          : "Refresh хийхэд алдаа гарлаа.",
      },
      { status: invalidToken ? 401 : 500 },
    );
  }
}
