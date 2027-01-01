import { readDb } from "../../../lib/db";
import { jsonOk } from "../../../lib/apiHelpers";

export async function GET() {
  const db = await readDb();
  const published = db.issues
    .filter((issue) => (issue.status || "published") === "published")
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || Number(b.id) - Number(a.id));
  return jsonOk({ issues: published });
}
