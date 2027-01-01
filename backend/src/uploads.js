import fs from "fs";
import fsPromises from "fs/promises";
import os from "os";
import path from "path";
import { Readable } from "stream";
import multer from "multer";
import { slugify } from "./db.js";

export const UPLOADS_ROOT = path.resolve(
  process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);
const TEMP_UPLOADS_DIR = path.join(os.tmpdir(), "brandknew-uploads");
const TUS_CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB chunks for memory-safe large PDF uploads

const IMAGE_MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml"
};

function getHostingerConfig() {
  return {
    apiToken: (process.env.HOSTINGER_API_TOKEN || "").trim(),
    username: (process.env.HOSTINGER_USERNAME || "").trim(),
    domain: (process.env.HOSTINGER_DOMAIN || "").trim(),
    baseDir: (process.env.HOSTINGER_UPLOAD_DIR || "uploads")
      .trim()
      .replace(/^\/+|\/+$/g, ""),
    publicUrl: (process.env.HOSTINGER_PUBLIC_URL || "")
      .trim()
      .replace(/\/+$/, "")
  };
}

export function isHostingerEnabled() {
  const cfg = getHostingerConfig();
  return Boolean(cfg.apiToken && cfg.username && cfg.domain);
}

let cachedSession = null;

async function getHostingerSession(forceRefresh = false) {
  if (
    !forceRefresh &&
    cachedSession &&
    Date.now() < cachedSession.expiresAt
  ) {
    return cachedSession;
  }

  const cfg = getHostingerConfig();
  const res = await fetch(
    "https://developers.hostinger.com/api/hosting/v1/files/upload-urls",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiToken}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        username: cfg.username,
        domain: cfg.domain
      })
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Hostinger auth failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  const tusBase = String(data.url || "").replace(/\/+$/, "");
  const fbBase = tusBase.replace(/\/api\/tus\/public_html$/, "");

  cachedSession = {
    tusBase,
    fbBase,
    authKey: data.auth_key,
    restAuthKey: data.rest_auth_key,
    expiresAt: Date.now() + 1000 * 60 * 60 * 5 // Refresh every 5h (JWT valid ~6h)
  };

  return cachedSession;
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

    const dir = isHostingerEnabled()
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
  const cfg = getHostingerConfig();
  if (isHostingerEnabled() && cfg.publicUrl) {
    const prefix = cfg.baseDir ? `${cfg.baseDir}/` : "";
    return `${cfg.publicUrl}/${prefix}${folder}/${filename}`;
  }
  return `/api/uploads/${folder}/${filename}`;
}

export function getContentTypeForFile(folder, filename) {
  if (folder === "pdfs") return "application/pdf";
  const ext = path.extname(filename || "").toLowerCase();
  return IMAGE_MIME_BY_EXT[ext] || "application/octet-stream";
}

async function uploadToHostingerOnce(filePath, relPath, fileSize, session) {
  const targetUrl = `${session.tusBase}/${relPath}?override=true`;
  const authHeaders = {
    "X-Auth": session.authKey,
    "X-Auth-Rest": session.restAuthKey,
    "Tus-Resumable": "1.0.0"
  };

  const initRes = await fetch(targetUrl, {
    method: "POST",
    headers: {
      ...authHeaders,
      "Upload-Length": String(fileSize),
      "Upload-Offset": "0"
    }
  });

  if (initRes.status === 401 || initRes.status === 403) {
    return { retryAuth: true };
  }

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => "");
    throw new Error(`Hostinger upload init failed (${initRes.status}): ${errText}`);
  }

  const handle = await fsPromises.open(filePath, "r");
  try {
    let offset = 0;
    const chunkBuf = Buffer.allocUnsafe(Math.min(TUS_CHUNK_SIZE, Math.max(1, fileSize)));

    while (offset < fileSize) {
      const toRead = Math.min(TUS_CHUNK_SIZE, fileSize - offset);
      const { bytesRead } = await handle.read(chunkBuf, 0, toRead, offset);
      if (bytesRead === 0) break;

      const payload = chunkBuf.subarray(0, bytesRead);
      const patchRes = await fetch(targetUrl, {
        method: "PATCH",
        headers: {
          ...authHeaders,
          "Content-Type": "application/offset+octet-stream",
          "Upload-Offset": String(offset)
        },
        body: payload
      });

      if (patchRes.status === 401 || patchRes.status === 403) {
        return { retryAuth: true };
      }

      if (!patchRes.ok) {
        const errText = await patchRes.text().catch(() => "");
        throw new Error(
          `Hostinger chunk upload failed (${patchRes.status}): ${errText}`
        );
      }

      offset += bytesRead;
    }
  } finally {
    await handle.close();
  }

  return { retryAuth: false };
}

export async function persistUploadedFile(file, { cleanupTemp = true } = {}) {
  const meta = file._brandknewMeta;

  if (isHostingerEnabled()) {
    const cfg = getHostingerConfig();
    const relPath = cfg.baseDir
      ? `${cfg.baseDir}/${meta.folder}/${file.filename}`
      : `${meta.folder}/${file.filename}`;

    let session = await getHostingerSession(false);
    let result = await uploadToHostingerOnce(
      file.path,
      relPath,
      file.size,
      session
    );

    if (result.retryAuth) {
      session = await getHostingerSession(true);
      result = await uploadToHostingerOnce(
        file.path,
        relPath,
        file.size,
        session
      );
      if (result.retryAuth) {
        throw new Error("Hostinger upload rejected after refreshing session.");
      }
    }

    if (cleanupTemp) {
      await fsPromises.unlink(file.path).catch(() => {});
    }
  }

  return {
    url: buildStoredUrl(meta.folder, file.filename),
    filename: file.filename,
    folder: meta.folder,
    size: file.size
  };
}

export async function cleanupTempUpload(file) {
  if (isHostingerEnabled() && file?.path) {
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

  if (isHostingerEnabled()) {
    const cfg = getHostingerConfig();
    const relPath = cfg.baseDir
      ? `${cfg.baseDir}/${folder}/${filename}`
      : `${folder}/${filename}`;

    let session = await getHostingerSession(false);
    let rawRes = await fetch(
      `${session.fbBase}/api/raw/public_html/${relPath}`,
      {
        headers: {
          "X-Auth": session.authKey,
          "X-Auth-Rest": session.restAuthKey
        }
      }
    );

    if (rawRes.status === 401 || rawRes.status === 403) {
      session = await getHostingerSession(true);
      rawRes = await fetch(
        `${session.fbBase}/api/raw/public_html/${relPath}`,
        {
          headers: {
            "X-Auth": session.authKey,
            "X-Auth-Rest": session.restAuthKey
          }
        }
      );
    }

    if (rawRes.status === 404) {
      return res.status(404).json({ error: "File not found" });
    }
    if (!rawRes.ok || !rawRes.body) {
      return res
        .status(502)
        .json({ error: `Unable to fetch file from Hostinger (${rawRes.status})` });
    }

    res.setHeader("Content-Type", contentType);
    const len = rawRes.headers.get("content-length");
    if (len) {
      res.setHeader("Content-Length", len);
    }
    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return Readable.fromWeb(rawRes.body).pipe(res);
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
