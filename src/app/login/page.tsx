import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { personal } from "@/lib/mode";
import { person } from "@/lib/user";
import { Mark } from "../mark";
import { Form } from "./form";

export const metadata: Metadata = { title: "Sign in to Hookbench", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  if (personal()) redirect("/app");
  const missing = ["BETTER_AUTH_SECRET"].filter((k) => !process.env[k]);
  if (!missing.length && (await person())) redirect("/app");
  return (
    <div className="mat">
      <header className="top"><Mark /></header>
      <main className="mid">
        {missing.length ? (
          <div className="card"><h1>Setup isn&rsquo;t finished</h1><p>Add {missing.join(" and ")} in Vercel, then redeploy. The README lists every step.</p></div>
        ) : (
          <Form fresh={(await searchParams).new !== undefined} open={!!process.env.INVITE_CODE} />
        )}
      </main>
    </div>
  );
}
