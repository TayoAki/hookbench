import type { NextConfig } from "next";

const policy = (scripts: string) =>
  [
    "default-src 'self'",
    `script-src ${scripts}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://i.ytimg.com",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.tiktok.com https://www.instagram.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

const dev = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
const shared = [
  // The site is for one person until it has a database, so search engines are asked to stay away.
  ...(process.env.DATABASE_URL ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
  { key: "X-Content-Type-Options", value: "nosniff" },
  // YouTube's player needs to know which site it's on, so the origin is sent and nothing more.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

export default {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: shared },
    // The board allows no inline scripts at all, only its own file and YouTube's player.
    { source: "/app", headers: [{ key: "Content-Security-Policy", value: policy("'self' https://www.youtube.com") }] },
    { source: "/((?!app$).*)", headers: [{ key: "Content-Security-Policy", value: policy(`'self' 'unsafe-inline'${dev}`) }] },
  ],
} satisfies NextConfig;
