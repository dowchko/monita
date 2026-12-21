import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";

export default async function SaveGiftImage(file: File) {
  // Зургийн хэмжээ шалгах
  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Зургийн хэмжээ буруу байна.");
  }

  // Зураг хадгалах хавтас
  const uploadDir = path.resolve(
    process.env.GIFT_UPLOAD_DIR || path.join(process.cwd(), "public", "upload"),
  );

  const buffer = Buffer.from(await file.arrayBuffer());

  const image = sharp(buffer, {
    limitInputPixels: 16_000_000,
  });

  const metadata = await image.metadata();

  // Зургийн төрөл шалгах
  if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")) {
    throw new Error("Зургийн төрөл тохирохгүй байна.");
  }

  // Хавтас байхгүй бол үүсгэх
  await mkdir(uploadDir, { recursive: true });

  const filename = `${randomUUID()}.webp`;
  const filePath = path.join(uploadDir, filename);

  // Зургийг шахаж хадгалах
  await image
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toFile(filePath);

  return {
    filePath,
    imageURL: `/upload/${filename}`,
  };
}
