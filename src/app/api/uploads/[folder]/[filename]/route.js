import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  getContentTypeForStoredFile,
  UPLOADS_ROOT
} from "../../../../../lib/uploads";

export async function GET(_request, context) {
  try {
    const { folder, filename } = await context.params;

    if (folder !== "images" && folder !== "pdfs") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const filePath = path.join(UPLOADS_ROOT, folder, filename);
    const resolved = path.resolve(filePath);
    const rootResolved = path.resolve(UPLOADS_ROOT, folder);

    if (!resolved.startsWith(rootResolved + path.sep)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = await fs.readFile(resolved);
    const contentType = getContentTypeForStoredFile(folder, filename);

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "public, max-age=31536000, immutable"
      }
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Unable to read file" }, { status: 500 });
  }
}
