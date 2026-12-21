import prisma from "@/lib/prisma";

export default async function GiftDay() {
  const duration = await prisma.monitaDuration.findFirst({
    orderBy: { id: "desc" },
  });

  if (!duration) return null;

  const start = new Date(
    duration.startDate.toISOString().slice(0, 10),
  ).getTime();

  const end = new Date(duration.endDate.toISOString().slice(0, 10)).getTime();

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ulaanbaatar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);

  const today = Date.UTC(getPart("year"), getPart("month") - 1, getPart("day"));

  if (today < start || today > end) return null;

  return Math.floor((today - start) / 86400000) + 1;
}
