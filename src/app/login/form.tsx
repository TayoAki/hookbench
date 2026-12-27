"use client";
import { useState } from "react";

export function Form({ fresh, open }: { fresh: boolean; open: boolean }) {
  const [make, setMake] = useState(fresh);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setWrong("");
    try {
      const r = await fetch(`/api/auth/${make ? "sign-up" : "sign-in"}/email`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(make ? { "x-invite-code": encodeURIComponent(f.code.trim()) } : {}) },
        body: JSON.stringify(make ? { name: f.email.split("@")[0], email: f.email, password: f.password } : { email: f.email, password: f.password }),
      });
      if (r.ok) return location.assign("/app");
      const d = await r.json().catch(() => ({}));
      setWrong(r.status === 429 ? "Too many tries. Wait a minute, then try again." : r.status === 401 ? "That email and password don't match." : d.message || "That didn't work. Try again.");
    } catch {
      setWrong("You seem to be offline. Check your connection, then try again.");
    }
    setBusy(false);
  }

  if (make && !open) return (
    <div className="card"><h1>Sign-up isn&rsquo;t open yet</h1><p>New accounts are paused for now.</p><p className="swap">Already have an account? <button type="button" onClick={() => setMake(false)}>Sign in</button></p></div>
  );
  return (
    <form className="card" onSubmit={send} key={String(make)}>
      <h1>{make ? "Create your account" : "Sign in"}</h1>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete={make ? "new-password" : "current-password"} minLength={make ? 10 : 1} maxLength={128} required />
      {make && <p className="hint">At least 10 characters.</p>}
      {make && <><label htmlFor="code">Invite code</label><input id="code" name="code" autoComplete="off" required /></>}
      <p className="err" role="alert">{wrong}</p>
      <button className="send" disabled={busy}>{busy ? "One moment" : make ? "Create account" : "Sign in"}</button>
      <p className="swap">{make ? "Already have an account?" : "New here?"} <button type="button" onClick={() => { setMake(!make); setWrong(""); }}>{make ? "Sign in" : "Create an account"}</button></p>
    </form>
  );
}
