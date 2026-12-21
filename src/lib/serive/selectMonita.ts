import prisma from "@/lib/prisma";
import { randomInt } from "node:crypto";

type MonitaUser = {
  id: number;
  gender: string | null;
};

type Assignment = {
  senderId: number;
  receivedId: number;
};

export default async function SelectMonita(senderID: number) {
  const receivedSelect = {
    id: true,
    firstname: true,
    lastname: true,
    department_name: true,
    jop_name: true,
  } as const;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await prisma.$transaction(
        async (tx: any) => {
          // 1. Өмнө нь сугалсан эсэх
          const existing = await tx.monita.findUnique({
            where: { senderId: senderID },
            include: {
              received: {
                select: receivedSelect,
              },
            },
          });

          if (existing) return existing;

          // 2. Хэрэглэгчид
          const users: MonitaUser[] = await tx.user.findMany({
            select: {
              id: true,
              gender: true,
            },
          });

          const sender = users.find((u) => u.id === senderID);

          if (!sender) {
            throw new Error("Хэрэглэгч олдсонгүй.");
          }

          // 3. Өмнөх сугалаанууд
          const assignments: Assignment[] = await tx.monita.findMany({
            select: {
              senderId: true,
              receivedId: true,
            },
          });

          const usedSenders = new Set(assignments.map((a) => a.senderId));

          const usedReceivers = new Set(assignments.map((a) => a.receivedId));

          const available = users.filter((u) => !usedReceivers.has(u.id));

          const remainingSenders = users.filter(
            (u) => u.id !== senderID && !usedSenders.has(u.id),
          );

          // 4. Боломжтой хүмүүсийг шүүх
          const candidates = available.filter((u) => {
            // Өөрийгөө сугалахгүй
            if (u.id === senderID) return false;

            // Сүүлийн хүн өөрийгөө сугалахаас сэргийлэх
            if (remainingSenders.length === 1 && available.length === 2) {
              const lastReceiver = available.find(
                (person) => person.id !== u.id,
              );

              return lastReceiver?.id !== remainingSenders[0].id;
            }

            return true;
          });

          if (candidates.length === 0) {
            throw new Error("Сугалах боломжтой хүн олдсонгүй.");
          }

          // 5. Эсрэг хүйсийн хүмүүс
          const oppositeGender = candidates.filter(
            (u) => u.gender && sender.gender && u.gender !== sender.gender,
          );

          // Эсрэг хүйс байхгүй бол бүх боломжит хүн
          const pool = oppositeGender.length > 0 ? oppositeGender : candidates;

          // 6. Random сонголт
          const selected = pool[randomInt(pool.length)];

          // 7. Database-д хадгалах
          return await tx.monita.create({
            data: {
              senderId: senderID,
              receivedId: selected.id,
            },
            include: {
              received: {
                select: receivedSelect,
              },
            },
          });
        },
        {
          isolationLevel: "Serializable",
        },
      );

      return {
        success: true,
        message: "Monita амжилттай сугаллаа.",
        data: result,
      };
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? error.code
          : undefined;

      const retryable = code === "P2034" || code === "P2002";

      if (!retryable || attempt === 4) {
        throw error;
      }
    }
  }

  throw new Error("Monita сугалахад алдаа гарлаа.");
}
