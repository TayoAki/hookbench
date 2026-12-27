import { timingSafeEqual, createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import boards from "../../public/data/boards.json";
import { db, sql } from "./db";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const baseURL = process.env.BETTER_AUTH_URL ?? (host ? `https://${host}` : "http://localhost:3000");
// Requests are trusted only from the address they were sent to. Vercel sets that header, so it holds for your own domain, the vercel.app address and previews.
const own = (req?: Request) => { const h = req?.headers.get("host"); return h ? [baseURL, `https://${h}`] : [baseURL]; };

const same = (a: string, b: string) => {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};

const first = boards.find((b) => b.id === "nurses")!;
const decode = (s?: string | null) => { try { return decodeURIComponent(s ?? "").trim(); } catch { return ""; } };

// Built on first use, so `next build` works before the database exists.
const make = () =>
  betterAuth({
    appName: "Hookbench",
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: own,
    database: db(),
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: { "/sign-in/email": { window: 60, max: 8 }, "/sign-up/email": { window: 60, max: 5 } },
    },
    databaseHooks: {
      user: {
        create: {
          // The owner's first search came from the prototype, so it moves into their account.
          after: async (user) => {
            await sql(`insert into board (user_id, id, topic, data, created_at) select $1, $2, $3, $4, to_timestamp($5 / 1000.0) where (select count(*) from "user") = 1 on conflict do nothing`, [user.id, first.id, first.topic, JSON.stringify(first), first.at]);
          },
        },
      },
    },
    hooks: {
      // Every search spends real money, so sign-up needs the code set in Vercel. With no code set, sign-up is closed.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        const want = process.env.INVITE_CODE;
        if (!want) throw new APIError("FORBIDDEN", { message: "Sign-up isn't open yet." });
        if (!same(decode(ctx.headers?.get("x-invite-code")), want.trim()))
          throw new APIError("FORBIDDEN", { message: "That invite code isn't right." });
      }),
    },
  });

let made: ReturnType<typeof make> | undefined;
export const auth = () => (made ??= make());
