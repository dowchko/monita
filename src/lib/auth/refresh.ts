import { JWT } from "next-auth/jwt";
export async function refreshAccessToken(token: JWT) {
  try {
    const res = await fetch(`${process.env.NEXTAUTH_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: token.refreshToken }),
    });
    console.log("Has refreshToken:", Boolean(token.refreshToken));
    const data = await res.json();

    if (!data?.success || !data?.data?.accessToken) {
      throw new Error("Invalid refresh response");
    }

    return {
      ...token,
      accessToken: data.data.accessToken,
      refreshToken: data.data.refreshToken ?? token.refreshToken,
      accessTokenExpires: Date.now() + 4 * 60 * 60 * 1000,
    };
  } catch (error) {
    console.error("Failed to refresh token", error);
    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}
