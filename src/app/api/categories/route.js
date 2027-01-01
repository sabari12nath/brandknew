import { readDb } from "../../../lib/db";
import { jsonOk } from "../../../lib/apiHelpers";

export async function GET() {
  const db = await readDb();
  const categories = [...db.categories].sort(
    (a, b) => (a.order || 0) - (b.order || 0)
  );
  return jsonOk({ categories });
}
