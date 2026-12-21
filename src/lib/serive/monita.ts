import prisma from "@/lib/prisma";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";

export async function startSms() {
  try {
    const username = process.env.NEXT_SMS_USERNAME;
    const smsPassword = process.env.NEXT_SMS_PASSWORD;
    const from = process.env.NEXT_SMS_PHONE || "245";

    if (!username || !smsPassword) {
      throw new Error("SMS тохиргоо дутуу байна.");
    }

    const users = await prisma.users.findMany({
      where: {
        role: "USER",
        isActive: "true",
        smsStatus: {
          not: "true",
        },
      },
      select: {
        id: true,
        phoneNumber: true,
      },
    });
    console.log("SMS users count:", users.length);
    let success = 0;
    let failed = 0;

    for (const user of users) {
      const phone = user.phoneNumber.trim();

      if (!phone) {
        failed++;
        continue;
      }

      try {
        // Түр нууц үг үүсгэх
        const password = Passwordgen();
        const hashedPassword = await bcrypt.hash(password, 12);

        // Database-д hash хадгалах
        await prisma.users.update({
          where: {
            id: user.id,
          },
          data: {
            passwordHash: hashedPassword,
          },
        });

        // SMS текст
        const message =
          `Monita арга хэмжээ эхэллээ!\n` +
          `Нэвтрэх дугаар: ${phone}\n` +
          `Түр нууц үг: ${password}\n` +
          `Нэвтрэх холбоос: ${process.env.MONITA_URL}/login`;

        const params = new URLSearchParams({
          username,
          password: smsPassword,
          from,
          to: phone,
          text: message,
        });

        // SMS илгээх
        const response = await fetch(
          `http://sms-special.gmobile.mn/cgi-bin/sendsms?${params}`,
          {
            method: "GET",
            signal: AbortSignal.timeout(10000),
            cache: "no-store",
          },
        );

        console.log("hi2", response);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        // SMS gateway хүсэлт хүлээн авсан
        await prisma.users.update({
          where: {
            id: user.id,
          },
          data: {
            smsStatus: "true",
          },
        });

        success++;

        console.log(`SMS success: user ${user.id}`);
      } catch (error) {
        failed++;

        console.error(
          `SMS failed: user ${user.id}`,
          error instanceof Error ? error.message : "Unknown error",
        );
      }
    }

    return {
      total: users.length,
      success,
      failed,
    };
  } catch (error) {
    console.error("startSms error:", error);
    throw error;
  }
}

export default function Passwordgen(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

  let password: string;

  do {
    password = Array.from(
      { length: 6 },
      () => chars[randomInt(chars.length)],
    ).join("");
  } while (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password));

  return password;
}
