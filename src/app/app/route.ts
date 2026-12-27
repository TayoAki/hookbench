import { page } from "@/board/page";
import { personal } from "@/lib/mode";
import { person } from "@/lib/user";

export const dynamic = "force-dynamic";
const version = (process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now())).slice(0, 10);

export async function GET() {
  if (!personal() && (!process.env.BETTER_AUTH_SECRET || !(await person()))) return new Response(null, { status: 302, headers: { location: "/login" } });
  return new Response(page(version, personal()), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
}
