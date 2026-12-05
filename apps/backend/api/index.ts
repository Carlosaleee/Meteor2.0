import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { AppModule } from "../src/app.module";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import express from "express";
import helmet from "helmet";

const app = express();
// Backlog P2 #1: 1 hop de proxy na Vercel — permite throttler por IP real do cliente.
app.set('trust proxy', 1);

type NestApp = Awaited<ReturnType<typeof NestFactory.create>>;
let nestApp: NestApp | null = null;

async function bootstrap(): Promise<NestApp> {
  if (!nestApp) {
    const instance = await NestFactory.create(AppModule, new ExpressAdapter(app), {
      abortOnError: false,
    });

    instance.use(helmet({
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

    // CORS estrito (auditoria 05/12): allowlist explicita de origens.
    // - Producao: apenas FRONTEND_ORIGIN (separada por virgula no dashboard).
    // - Dev: localhost:3000/3001 tambem. A regex generica *-*.vercel.app foi
    //   REMOVIDA (aceitava previews de projetos de terceiros) e `credentials`
    //   saiu (o app nao usa cookies — frontend fala via proxy same-origin /api).
    const rawOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000";
    const allowedOrigins = rawOrigin.split(",").map((o) => o.trim()).filter(Boolean);
    const isDev = process.env.NODE_ENV !== "production";
    if (isDev) {
      allowedOrigins.push("http://localhost:3000", "http://localhost:3001");
    }
    const corsOrigin = (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) return callback(null, true); // allow non-browser requests (cron, health)
      const isAllowed = allowedOrigins.includes(origin);
      callback(isAllowed ? null : new Error(`CORS: origin not allowed — ${origin}`), isAllowed);
    };
    instance.enableCors({ origin: corsOrigin });

    await instance.init();
    nestApp = instance;
  }
  return nestApp;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    const application = await bootstrap();
    const instance = application.getHttpAdapter().getInstance() as (
      req: VercelRequest,
      res: VercelResponse,
    ) => void | Promise<void>;
    await instance(req, res);
  } catch (err) {
    console.error("serverless handler error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("content-type", "text/plain; charset=utf-8");
      res.end("Internal Server Error");
    }
  }
}
