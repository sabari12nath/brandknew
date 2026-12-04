import { readDb } from "../../../../lib/db";
import { jsonOk, withAdmin } from "../../../../lib/apiHelpers";

export async function GET() {
  return withAdmin(async () => {
    const db = await readDb();
    return jsonOk({ messages: db.messages });
  });
}
