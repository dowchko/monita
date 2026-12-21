import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";

export default async function SaveGiftImage(file: File) {
  if (file.size > 5 * 1024 * 1024 || file.size === 0) {
    throw new Error("Зургийн хэмжээ буруу байна.");
  }

  const uploadDir = process.env.GIFT_UPLOAD_DIR;

  if (!uploadDir) {
    throw new Error("GIFT_UPLOAD_DIR тохиргоо байхгүй.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const image = sharp(buffer, {
    limitInputPixels: 16000000,
  });

  const metadata = await image.metadata();

  if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")) {
    throw new Error("Зургийн төрөл тохирохгүй байна.");
  }

  await mkdir(uploadDir, { recursive: true });

  const filename = `${randomUUID()}.webp`;
  const filePath = path.join(uploadDir, filename);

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
    imageURL: `/api/gift/image/${filename}`,
  };
}
