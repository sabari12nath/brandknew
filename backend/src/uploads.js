import fs from "fs";
import path from "path";
import multer from "multer";
import { slugify } from "./db.js";

export const UPLOADS_ROOT = path.resolve(
  process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

const IMAGE_MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml"
};

fs.mkdirSync(path.join(UPLOADS_ROOT, "images"), { recursive: true });
fs.mkdirSync(path.join(UPLOADS_ROOT, "pdfs"), { recursive: true });

export function getUploadFolder(filename, mimeType, forcedKind) {
  const ext = path.extname(filename || "").toLowerCase();
  const isPdf =
    forcedKind === "pdf" ||
    ext === ".pdf" ||
    mimeType === "application/pdf";

  if (isPdf && ext === ".pdf") {
    return { folder: "pdfs", ext: ".pdf", isPdf: true };
  }

  if (forcedKind !== "pdf" && IMAGE_MIME_BY_EXT[ext]) {
    return { folder: "images", ext, isPdf: false };
  }

  return null;
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const forcedKind =
      typeof req.body?.kind === "string" ? req.body.kind : undefined;
    const meta = getUploadFolder(file.originalname, file.mimetype, forcedKind);
    if (!meta) {
      return cb(
        new Error(
          "Unsupported file type. Upload a PDF or JPG/PNG/WEBP/GIF/SVG image."
        )
      );
    }

    const dir = path.join(UPLOADS_ROOT, meta.folder);
    fs.mkdirSync(dir, { recursive: true });
    file._brandknewMeta = meta;
    cb(null, dir);
  },
  filename(_req, file, cb) {
    const ext =
      file._brandknewMeta?.ext || path.extname(file.originalname).toLowerCase();
    const base = slugify(path.basename(file.originalname, ext)) || "upload";
    cb(null, `${base}-${Date.now()}${ext}`);
  }
});

// No size limit for PDFs; 10 MB limit for images enforced after upload.
export const uploadMiddleware = multer({
  storage,
  fileFilter(req, file, cb) {
    const forcedKind =
      typeof req.body?.kind === "string" ? req.body.kind : undefined;
    const meta = getUploadFolder(file.originalname, file.mimetype, forcedKind);
    if (!meta) {
      return cb(
        new Error(
          "Unsupported file type. Upload a PDF or JPG/PNG/WEBP/GIF/SVG image."
        )
      );
    }
    cb(null, true);
  }
});

export function buildStoredUrl(folder, filename) {
  return `/api/uploads/${folder}/${filename}`;
}

export function getContentTypeForFile(folder, filename) {
  if (folder === "pdfs") return "application/pdf";
  const ext = path.extname(filename || "").toLowerCase();
  return IMAGE_MIME_BY_EXT[ext] || "application/octet-stream";
}

export function sendStoredFile(folder, filename, res) {
  if (folder !== "images" && folder !== "pdfs") {
    return res.status(404).json({ error: "Not found" });
  }
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const folderRoot = path.resolve(UPLOADS_ROOT, folder);
  const resolved = path.resolve(folderRoot, filename);
  if (!resolved.startsWith(folderRoot + path.sep)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ error: "File not found" });
  }

  res.setHeader("Content-Type", getContentTypeForFile(folder, filename));
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  return res.sendFile(resolved);
}
