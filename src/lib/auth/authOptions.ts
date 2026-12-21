import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { JWT } from "next-auth/jwt";

const API_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    if (typeof token.refreshToken !== "string") {
      return {
        ...token,
        error: "MissingRefreshToken",
      };
    }

    const response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refreshToken: token.refreshToken,
      }),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || !result.data?.accessToken) {
      throw new Error(result.message || "Refresh token failed");
    }

    return {
      ...token,
      accessToken: result.data.accessToken,
      refreshToken: result.data.refreshToken || token.refreshToken,
      accessTokenExpires: Date.now() + 4 * 60 * 60 * 1000,
      error: undefined,
    };
  } catch (error) {
    console.error("Refresh error:", error);

    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    CredentialsProvider({
      name: "Credentials",

      credentials: {
        username: {
          label: "Утасны дугаар",
          type: "text",
        },
        password: {
          label: "Нууц үг",
          type: "password",
        },
      },

      async authorize(credentials) {
        console.log("Authorize called");
        console.log("Username exists:", Boolean(credentials?.username));
        console.log("Password exists:", Boolean(credentials?.password));
        console.log("API URL:", process.env.NEXTAUTH_URL);
        if (!credentials?.username || !credentials.password) {
          return null;
        }

        const response = await fetch(`${API_URL}/api/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mobile: credentials.username,
            password: credentials.password,
          }),
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          return null;
        }

        const user = result.data;

        if (!user.accessToken || !user.refreshToken) {
          console.error("Login API token буцаасангүй.");
          return null;
        }

        console.log("Login has refreshToken:", Boolean(user.refreshToken));

        return {
          id: String(user.id),
          name: user.firstname,
          mobile: user.mobile,
          role: user.role,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: user.accessTokenExpires,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      // Анх нэвтрэх үед
      if (user) {
        const u = user as any;

        return {
          ...token,
          id: u.id,
          mobile: u.mobile,
          role: u.role,
          accessToken: u.accessToken,
          refreshToken: u.refreshToken,
          accessTokenExpires:
            u.accessTokenExpires || Date.now() + 4 * 60 * 60 * 1000,
          error: undefined,
        };
      }

      // Access token хугацаатай хэвээр бол refresh хийхгүй
      if (
        typeof token.accessTokenExpires === "number" &&
        Date.now() < token.accessTokenExpires
      ) {
        return token;
      }

      // Алдаатай эсвэл refresh token байхгүй бол дахин дуудахгүй
      if (token.error || !token.refreshToken) {
        return token;
      }

      // Access token дууссан үед
      return await refreshAccessToken(token);
    },

    async session({ session, token }) {
      if (session.user) {
        Object.assign(session.user, {
          id: token.id,
          mobile: token.mobile,
          role: token.role,
        });
      }

      Object.assign(session, {
        error: token.error,
      });

      return session;
    },
  },
};
