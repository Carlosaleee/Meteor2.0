import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';

/**
 * Pipe de validacao para query params (auditoria de seguranca 05/12).
 *
 * O projeto nao usa class-validator — o padrao de validacao e o Zod (ja
 * presente no backend). Este pipe recebe o schema da rota e valida o valor
 * bruto do query param antes de chegar ao service:
 *
 *   @Get()
 *   getNews(@Query('category', new ZodValidationPipe(categorySchema)) category?: string)
 *
 * Valores invalidos viram 400 VALIDATION_ERROR (envelope padrao da API).
 * `.optional()` no schema permite o param ausente (comportamento atual das rotas).
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: z.ZodType) {}

  transform(value: unknown): unknown {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new BadRequestException(issue ? `${issue.path.join('.') || 'value'}: ${issue.message}` : 'Invalid parameter');
    }
    return result.data;
  }
}

/**
 * Schema comum de query param "slug" (ids de localidade, categoria, setor).
 * Limita tamanho e conjunto de caracteres — bloqueia payloads arbitrarios
 * (HTML, path traversal, strings gigantes) sem friccao para valores legitimos.
 */
export const slugQuery = (name: string): z.ZodType<string | undefined> =>
  z
    .string()
    .max(64, `${name} too long`)
    .regex(/^[a-zA-Z0-9-]*$/, `${name} must be alphanumeric (letters, digits, hyphen)`)
    .optional();
