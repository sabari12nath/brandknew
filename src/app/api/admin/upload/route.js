import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";
import { saveUploadedFile } from "../../../../lib/uploads";

export async function POST(request) {
  return withAdmin(async () => {
    try {
      const formData = await request.formData();
      const file = formData.get("file");
      const kind = formData.get("kind");

      if (!file || typeof file === "string") {
        return jsonError("No file provided.", 400);
      }

      const saved = await saveUploadedFile(
        file,
        typeof kind === "string" ? kind : undefined
      );

      return jsonOk(
        {
          url: saved.url,
          filename: saved.filename,
          folder: saved.folder,
          size: saved.size
        },
        201
      );
    } catch (error) {
      return jsonError(error.message || "Upload failed.", 400);
    }
  });
}
