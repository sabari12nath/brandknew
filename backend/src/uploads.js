import fs from "fs";
import fsPromises from "fs/promises";
import os from "os";
import path from "path";
import multer from "multer";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { slugify } from "./db.js";

export const UPLOADS_ROOT = path.resolve(
  process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);
const TEMP_UPLOADS_DIR = path.join(os.tmpdir(), "brandknew-uploads");

const IMAGE_MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml"
};

export function isObjectStorageEnabled() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      (process.env.S3_BUCKET || process.env.AWS_ENDPOINT_URL_S3)
  );
}

function getBucketName() {
  return (process.env.S3_BUCKET || "uploads").trim();
}

let s3Client;
function getS3Client() {
  if (!s3Client) {
    s3Client = new S3Client({
      region: process.env.AWS_REGION || "ap-southeast-1",
      endpoint: process.env.AWS_ENDPOINT_URL_S3 || undefined,
      forcePathStyle: true, // Required for Neon Object Storage & R2/MinIO compatibility
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
      }
    });
  }
  return s3Client;
}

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

    const dir = isObjectStorageEnabled()
      ? path.join(TEMP_UPLOADS_DIR, meta.folder)
      : path.join(UPLOADS_ROOT, meta.folder);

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

export async function persistUploadedFile(file, { cleanupTemp = true } = {}) {
  const meta = file._brandknewMeta;
  const key = `${meta.folder}/${file.filename}`;

  if (isObjectStorageEnabled()) {
    const stream = fs.createReadStream(file.path);
    const uploader = new Upload({
      client: getS3Client(),
      params: {
        Bucket: getBucketName(),
        Key: key,
        Body: stream,
        ContentType: getContentTypeForFile(meta.folder, file.filename),
        CacheControl: "public, max-age=31536000, immutable"
      }
    });

    await uploader.done();

    if (cleanupTemp) {
      await fsPromises.unlink(file.path).catch(() => {});
    }
  }

  return {
    key,
    url: buildStoredUrl(meta.folder, file.filename),
    filename: file.filename,
    folder: meta.folder,
    size: file.size
  };
}

export async function cleanupTempUpload(file) {
  if (isObjectStorageEnabled() && file?.path) {
    await fsPromises.unlink(file.path).catch(() => {});
  }
}

export async function sendStoredFile(folder, filename, res) {
  if (folder !== "images" && folder !== "pdfs") {
    return res.status(404).json({ error: "Not found" });
  }
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const contentType = getContentTypeForFile(folder, filename);

  if (isObjectStorageEnabled()) {
    try {
      const response = await getS3Client().send(
        new GetObjectCommand({
          Bucket: getBucketName(),
          Key: `${folder}/${filename}`
        })
      );

      res.setHeader("Content-Type", response.ContentType || contentType);
      if (response.ContentLength) {
        res.setHeader("Content-Length", String(response.ContentLength));
      }
      res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return response.Body.pipe(res);
    } catch (error) {
      if (
        error?.name === "NoSuchKey" ||
        error?.$metadata?.httpStatusCode === 404
      ) {
        return res.status(404).json({ error: "File not found" });
      }
      return res.status(500).json({ error: "Unable to fetch file from storage" });
    }
  }

  const folderRoot = path.resolve(UPLOADS_ROOT, folder);
  const resolved = path.resolve(folderRoot, filename);
  if (!resolved.startsWith(folderRoot + path.sep)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ error: "File not found" });
  }

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  return res.sendFile(resolved);
}
