import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";
import type { Env } from "./common/config/env.schema";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { abortOnError: false });
  // Backlog P2 #1: atrás da Vercel há 1 proxy — 'trust proxy' 1 faz o Express
  // confiar no primeiro X-Forwarded-For, senão todo cliente rate-limited
  // compartilha o IP do proxy (risco real de 429 em massa em produção).
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  const config = app.get(ConfigService<Env, true>);
  const origin = config.get("FRONTEND_ORIGIN", { infer: true });

  // Security headers — helmet com CSP de API (auditoria 05/12: era contentSecurityPolicy: false)
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const helmet = require("helmet");
    app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }));
  } catch {
    app.use((_: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("X-XSS-Protection", "0");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      next();
    });
  }

  // CORS restrito (auditoria 05/12): allowlist = FRONTEND_ORIGIN (+ localhost so em dev),
  // sem `credentials` (app nao usa cookies).
  const allowedOrigins = origin.split(",").map((o) => o.trim()).filter(Boolean);
  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.push("http://localhost:3000", "http://localhost:3001");
  }
  app.enableCors({
    origin: (reqOrigin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
      if (!reqOrigin) return cb(null, true);
      const ok = allowedOrigins.includes(reqOrigin);
      cb(ok ? null : new Error(`CORS: origin not allowed — ${reqOrigin}`), ok);
    },
  });
  const port = config.get("PORT", { infer: true });
  await app.listen(port);
}

void bootstrap();
