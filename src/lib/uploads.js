import fs from "fs/promises";
import path from "path";
import { slugify } from "./db";

export const UPLOADS_ROOT = path.join(process.cwd(), "data", "uploads");

const IMAGE_MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml"
};

export function getAllowedUploadMeta(filename, mimeType, forcedKind) {
  const ext = path.extname(filename || "").toLowerCase();
  const isPdf =
    forcedKind === "pdf" ||
    ext === ".pdf" ||
    mimeType === "application/pdf";

  if (isPdf && ext === ".pdf") {
    return {
      folder: "pdfs",
      ext: ".pdf",
      contentType: "application/pdf",
      maxBytes: null
    };
  }

  if (forcedKind !== "pdf" && IMAGE_MIME_BY_EXT[ext]) {
    return {
      folder: "images",
      ext,
      contentType: IMAGE_MIME_BY_EXT[ext],
      maxBytes: 10 * 1024 * 1024
    };
  }

  return null;
}

export async function saveUploadedFile(file, forcedKind) {
  const meta = getAllowedUploadMeta(file.name, file.type, forcedKind);
  if (!meta) {
    throw new Error(
      "Unsupported file type. Upload a PDF or JPG/PNG/WEBP/GIF/SVG image."
    );
  }

  if (meta.maxBytes && file.size > meta.maxBytes) {
    const maxMb = Math.round(meta.maxBytes / (1024 * 1024));
    throw new Error(`File exceeds ${maxMb} MB limit.`);
  }

  const targetDir = path.join(UPLOADS_ROOT, meta.folder);
  await fs.mkdir(targetDir, { recursive: true });

  const baseName = slugify(path.basename(file.name, meta.ext)) || "upload";
  const safeFilename = `${baseName}-${Date.now()}${meta.ext}`;
  const targetPath = path.join(targetDir, safeFilename);

  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(targetPath, buffer);

  return {
    folder: meta.folder,
    filename: safeFilename,
    size: file.size,
    contentType: meta.contentType,
    url: `/api/uploads/${meta.folder}/${safeFilename}`,
    buffer
  };
}

export function getContentTypeForStoredFile(folder, filename) {
  if (folder === "pdfs") return "application/pdf";
  const ext = path.extname(filename || "").toLowerCase();
  return IMAGE_MIME_BY_EXT[ext] || "application/octet-stream";
}
