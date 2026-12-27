import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { personal } from "@/lib/mode";
import { Mark } from "./mark";

export const dynamic = "force-dynamic";

export default function Home() {
  if (personal()) redirect("/app");
  return (
    <div className="mat">
      <header className="top"><Mark /><Link href="/login">Sign in</Link></header>
      <main>
        <section className="hero">
          <div>
            <h1>Know what to film next, and why it should work</h1>
            <p>Type a topic. Hookbench finds the short videos that beat their creator&rsquo;s usual reach, shows how each one opens, and plans six of your own.</p>
            <Link className="cta" href="/login?new">Create an account</Link>
            <small>Invite only for now. You&rsquo;ll need a code.</small>
          </div>
          <div className="shot"><Image src="/board.webp" width={1600} height={1000} alt="A board about home espresso. Hooks on the left connect to six planned videos on the right." priority /></div>
        </section>
        <section className="gets">
          <div style={{ background: "var(--hear)" }}><h2>Videos worth studying</h2><p>YouTube Shorts, TikTok and Reels, scored by views against followers, so a small account&rsquo;s breakout beats a big account&rsquo;s average day.</p></div>
          <div style={{ background: "var(--read)" }}><h2>Templates from real hits</h2><p>Turn any video into a fill-in-the-blank script. Play it beside its parts and jump to each one.</p></div>
          <div style={{ background: "var(--see)" }}><h2>Plans with all seven parts</h2><p>Topic, hooks, value, structure, call to action, format and editing style, ready to film.</p></div>
        </section>
      </main>
    </div>
  );
}
