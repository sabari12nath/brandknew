import { extractText, getDocumentProxy, getMeta } from "unpdf";
import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";
import { saveUploadedFile } from "../../../../lib/uploads";

function cleanExtractedText(pages) {
  const joined = (Array.isArray(pages) ? pages : [String(pages || "")])
    .map((page) => String(page || "").trim())
    .filter(Boolean)
    .join("\n\n");

  const normalized = joined
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];

  // Split into clean editorial paragraphs; if PDF lines had single breaks, group sensibly.
  const blocks = normalized
    .split(/\n{2,}/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  return blocks;
}

export async function POST(request) {
  return withAdmin(async () => {
    try {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || typeof file === "string") {
        return jsonError("Please choose a PDF file.", 400);
      }

      const saved = await saveUploadedFile(file, "pdf");
      const uint8 = new Uint8Array(saved.buffer);
      const pdf = await getDocumentProxy(uint8);

      const [{ totalPages, text }, meta] = await Promise.all([
        extractText(pdf, { mergePages: false }),
        getMeta(pdf).catch(() => ({ info: {} }))
      ]);

      const paragraphs = cleanExtractedText(text);
      const rawFilenameTitle = file.name
        .replace(/\.pdf$/i, "")
        .replace(/[-_]+/g, " ")
        .trim();

      const extractedTitle =
        String(meta?.info?.Title || "").trim() || rawFilenameTitle;
      const extractedAuthor = String(meta?.info?.Author || "").trim();
      const excerpt = paragraphs[0]
        ? paragraphs[0].slice(0, 220) +
          (paragraphs[0].length > 220 ? "…" : "")
        : "";

      return jsonOk({
        pdfUrl: saved.url,
        filename: saved.filename,
        totalPages,
        title: extractedTitle,
        author: extractedAuthor,
        excerpt,
        content: paragraphs.join("\n\n"),
        paragraphCount: paragraphs.length
      });
    } catch (error) {
      return jsonError(error.message || "Unable to parse PDF.", 400);
    }
  });
}
