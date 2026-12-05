import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// CSP do frontend (auditoria 05/12 — antes: nenhum header de seguranca).
// Recursos reais mapeados no codigo:
// - img: tiles OSM/RainViewer, imagens wixstatic (WSL), /public, data:/blob:
// - connect: proxy same-origin /api, api.rainviewer.com, router.project-osrm.org
//   (em dev tambem localhost:3001 e o ws do HMR)
// - style: 'unsafe-inline' obrigatorio — Tailwind inline + popups Leaflet + ApexCharts
// - script: 'unsafe-inline' — bootstrap de hidratacao do App Router do Next (sem
//   middleware de nonce); ainda bloqueia script externo de origens cruzadas.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https://api.rainviewer.com https://tilecache.rainviewer.com https://router.project-osrm.org${isDev ? " ws: wss: http://localhost:3000 http://localhost:3001" : ""}`,
  "worker-src 'self' blob:",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
