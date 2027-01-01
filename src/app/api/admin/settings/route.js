import { mutateDb, readDb } from "../../../../lib/db";
import { jsonError, jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();
    return jsonOk({ settings: db.settings });
  });
}

export async function PATCH(request) {
  return withAdmin(async () => {
    try {
      const body = await request.json();

      const settings = await mutateDb((db) => {
        db.settings = {
          ...db.settings,
          magazineName:
            body.magazineName !== undefined
              ? String(body.magazineName).trim() || db.settings.magazineName
              : db.settings.magazineName,
          tagline:
            body.tagline !== undefined
              ? String(body.tagline).trim()
              : db.settings.tagline,
          contactEmail:
            body.contactEmail !== undefined
              ? String(body.contactEmail).trim()
              : db.settings.contactEmail,
          featuredIssueLabel:
            body.featuredIssueLabel !== undefined
              ? String(body.featuredIssueLabel).trim()
              : db.settings.featuredIssueLabel,
          allowPublicSubmissions:
            body.allowPublicSubmissions !== undefined
              ? Boolean(body.allowPublicSubmissions)
              : db.settings.allowPublicSubmissions
        };
        return db.settings;
      });

      return jsonOk({ settings });
    } catch {
      return jsonError("Invalid settings payload.", 400);
    }
  });
}
