import { getAdminSession } from "../../../../lib/adminAuth";
import { jsonOk } from "../../../../lib/apiHelpers";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return jsonOk({ authenticated: false });
  }
  return jsonOk({ authenticated: true, email: session.email });
}
