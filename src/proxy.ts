import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  console.log("Authenticated:", Boolean(token));
  console.log("Role:", token?.role);

  if (!token) {
    return NextResponse.json({ message: "Нэвтэрнэ үү." }, { status: 401 });
  }

  if (String(token.role).toUpperCase() !== "ADMIN") {
    return NextResponse.json(
      { message: "Танд эрх байхгүй байна." },
      { status: 403 },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/monita/start", "/api/users/:path*", "/api/dashboard/:path*"],
};
