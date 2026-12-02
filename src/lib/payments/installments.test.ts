import { describe, expect, it } from 'vitest';
import { DEFAULT_CARD_RATES as R, installmentOption, installmentOptions, netFactor } from './installments';

describe('parcelamento no cartão', () => {
  it('até 3x o cliente paga o valor normal (UaiCasa absorve)', () => {
    for (const n of [1, 2, 3]) {
      const o = installmentOption(300_000, n);
      expect(o.withInterest).toBe(false);
      expect(o.totalCents).toBe(300_000);
      expect(o.netCents).toBeLessThan(300_000);
    }
    expect(installmentOption(300_000, 3).installmentCents).toBe(100_000);
  });

  it('de 4x a 10x repassa taxas e antecipação: UaiCasa recebe o valor cheio', () => {
    for (let n = 4; n <= 10; n++) {
      const o = installmentOption(300_000, n);
      expect(o.withInterest).toBe(true);
      expect(o.totalCents).toBe(o.installmentCents * n);
      expect(o.netCents).toBeGreaterThanOrEqual(300_000);
      expect(o.netCents).toBeLessThan(300_000 + 100 * n); // só arredondamento
    }
  });

  it('fator líquido: 10x = 1 − 3,49% − 2%×5,5', () => {
    expect(netFactor(10, R)).toBeCloseTo(1 - 0.0349 - 0.11, 6);
  });

  it('gera 10 opções', () => {
    expect(installmentOptions(100_000).map((o) => o.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
