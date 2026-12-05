import {
  Controller,
  Get,
  Post,
  HttpCode,
  HttpStatus,
  Headers,
  Query,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { RefreshService } from './refresh.service';
import { ZodValidationPipe, slugQuery } from '../validation/zod-validation.pipe';

@Controller('v1/cron')
export class CronController {
  private readonly logger = new Logger(CronController.name);

  constructor(private readonly refreshService: RefreshService) {}

  @Get('status')
  getStatus() {
    return this.refreshService.getStatus();
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Headers('x-cron-secret') secret?: string,
    @Headers('authorization') authorization?: string,
    @Query('scope', new ZodValidationPipe(slugQuery('scope'))) scope?: string,
  ) {
    return this.runRefresh(this.extractSecret(secret, authorization), scope);
  }

  @Get('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshFromCron(
    @Headers('x-cron-secret') secret?: string,
    @Headers('authorization') authorization?: string,
    @Query('scope', new ZodValidationPipe(slugQuery('scope'))) scope?: string,
  ) {
    return this.runRefresh(this.extractSecret(secret, authorization), scope);
  }

  /**
   * Fontes aceitas (todas exigem o valor real de CRON_SECRET):
   * - `Authorization: Bearer <secret>` — mecanismo nativo dos crons da Vercel
   * - `x-cron-secret: <secret>` — uso manual
   *
   * `?secret=<secret>` foi REMOVIDO (05/12, auditoria de seguranca): query string
   * vaza em logs de acesso, historico de navegador e cabecalho Referer.
   *
   * O header `x-vercel-cron: 1` NAO autoriza: e spoofavel por qualquer cliente.
   */
  private extractSecret(headerSecret?: string, authorization?: string): string | undefined {
    if (authorization?.startsWith('Bearer ')) {
      return authorization.slice('Bearer '.length).trim();
    }
    return headerSecret;
  }

  /** Comparacao constant-time — evita timing attack na diferenca de bytes. */
  private secretMatches(provided: string, expected: string): boolean {
    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) {
      // compara com um buffer do mesmo tamanho para nao vazar o comprimento
      timingSafeEqual(a, Buffer.alloc(a.length));
      return false;
    }
    return timingSafeEqual(a, b);
  }

  private async runRefresh(secret?: string, scope?: string) {
    const expected = process.env.CRON_SECRET;
    if (!expected) {
      this.logger.error('CRON_SECRET nao configurado — refresh negado');
      throw new UnauthorizedException('CRON_SECRET not configured');
    }
    if (!secret || !this.secretMatches(secret, expected)) {
      this.logger.warn('Tentativa de refresh com secret invalido');
      throw new UnauthorizedException('Invalid CRON_SECRET');
    }

    this.logger.log(`Refresh triggered (scope=${scope ?? 'all'})`);
    if (scope === 'news') {
      return this.refreshService.refreshNews();
    }
    return this.refreshService.refreshAll();
  }
}
