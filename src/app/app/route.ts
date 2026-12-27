import { page } from "@/board/page";
import { person } from "@/lib/user";

export const dynamic = "force-dynamic";
const version = (process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now())).slice(0, 10);

export async function GET() {
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET || !(await person())) return new Response(null, { status: 302, headers: { location: "/login" } });
  return new Response(page(version), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
}
