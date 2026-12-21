import prisma from "@/lib/prisma";
import { randomInt } from "node:crypto";

export default async function SelectMonita(senderID: number) {
  const receivedSelect = {
    id: true,
    firsname: true,
    lastname: true,
    deparmentName: true,
    jobName: true,
  } as const;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await prisma.$transaction(
        async (tx) => {
          // 1. Өмнө нь сугалсан эсэх
          const existing = await tx.monita.findUnique({
            where: {
              senderId: senderID,
            },
            include: {
              received: {
                select: receivedSelect,
              },
            },
          });

          if (existing) {
            return existing;
          }

          // 2. Зөвхөн идэвхтэй хэрэглэгчид
          const users = await tx.users.findMany({
            where: {
              isActive: "true",
              role: "USER",
            },
            select: {
              id: true,
              gender: true,
              isSelected: true,
            },
          });

          const sender = users.find((u) => u.id === senderID);

          if (!sender) {
            throw new Error("Хэрэглэгч идэвхгүй эсвэл олдсонгүй.");
          }

          // 3. Өмнөх сугалаанууд
          const assignments = await tx.monita.findMany({
            select: {
              senderId: true,
              receivedId: true,
            },
          });

          const usedSenders = new Set(assignments.map((a) => a.senderId));

          const usedReceivers = new Set(assignments.map((a) => a.receivedId));

          // Сугалагдаагүй хэрэглэгчид
          const available = users.filter(
            (u) => u.isSelected === "false" && !usedReceivers.has(u.id),
          );

          const remainingSenders = users.filter(
            (u) => u.id !== senderID && !usedSenders.has(u.id),
          );

          // 4. Сугалах боломжтой хүмүүс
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

          // 5. Хүйсийн нэршлийг жигд болгох
          const normalizeGender = (value: string | null) =>
            value?.trim().toLowerCase().replace("famale", "female");

          const senderGender = normalizeGender(sender.gender);

          // Эсрэг хүйсийн хүмүүсийг давуу эрхтэй сонгох
          const oppositeGender = candidates.filter((u) => {
            const gender = normalizeGender(u.gender);

            return (
              (senderGender === "male" && gender === "female") ||
              (senderGender === "female" && gender === "male")
            );
          });

          const pool = oppositeGender.length > 0 ? oppositeGender : candidates;

          // 6. RANDOM СОНГОЛТ
          const selected = pool[randomInt(pool.length)];

          // 7. Monita хүснэгтэд хадгалах
          const assignment = await tx.monita.create({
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

          // 8. Сонгогдсон хүний isSelected шинэчлэх
          await tx.users.update({
            where: {
              id: selected.id,
            },
            data: {
              isSelected: "true",
            },
          });

          return assignment;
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
