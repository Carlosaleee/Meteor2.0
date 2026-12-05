import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe, slugQuery } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  it('deve aceitar valor valido e retornar o dado parseado', () => {
    const pipe = new ZodValidationPipe(z.string().max(20));
    expect(pipe.transform('ilha-comprida')).toBe('ilha-comprida');
  });

  it('deve aceitar undefined quando o schema e optional', () => {
    const pipe = new ZodValidationPipe(slugQuery('locationId'));
    expect(pipe.transform(undefined)).toBeUndefined();
  });

  it('deve aceitar string vazia (param presente sem valor)', () => {
    const pipe = new ZodValidationPipe(slugQuery('category'));
    expect(pipe.transform('')).toBe('');
  });

  it('deve rejeitar valor acima do limite de tamanho', () => {
    const pipe = new ZodValidationPipe(slugQuery('locationId'));
    expect(() => pipe.transform('a'.repeat(65))).toThrow(BadRequestException);
  });

  it('deve rejeitar caracteres fora do conjunto slug (injecao)', () => {
    const pipe = new ZodValidationPipe(slugQuery('category'));
    expect(() => pipe.transform('../etc/passwd')).toThrow(BadRequestException);
    expect(() => pipe.transform('<script>alert(1)</script>')).toThrow(BadRequestException);
    expect(() => pipe.transform('a b')).toThrow(BadRequestException);
  });

  it('deve rejeitar tipo nao-string', () => {
    const pipe = new ZodValidationPipe(slugQuery('sector'));
    expect(() => pipe.transform({ evil: true })).toThrow(BadRequestException);
    expect(() => pipe.transform(['a'])).toThrow(BadRequestException);
  });

  it('deve validar schemas mais estritos (enum)', () => {
    const pipe = new ZodValidationPipe(z.enum(['news', 'all']).optional());
    expect(pipe.transform('news')).toBe('news');
    expect(pipe.transform(undefined)).toBeUndefined();
    expect(() => pipe.transform('other')).toThrow(BadRequestException);
  });
});
