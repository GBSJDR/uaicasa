import { describe, expect, it } from 'vitest';
import { applyAdjustment } from './adjust';

describe('ajuste manual de preço', () => {
  it('percentual, valor e valor final', () => {
    expect(applyAdjustment(200_000, 'pct_up', 10)).toBe(220_000);
    expect(applyAdjustment(200_000, 'pct_down', 15)).toBe(170_000);
    expect(applyAdjustment(200_000, 'add', 150)).toBe(215_000);
    expect(applyAdjustment(200_000, 'sub', 500.5)).toBe(149_950);
    expect(applyAdjustment(200_000, 'final', 1800)).toBe(180_000);
    expect(applyAdjustment(200_000, 'none', 99)).toBe(200_000);
    expect(applyAdjustment(200_000, 'sub', 5000)).toBe(0);
    expect(applyAdjustment(200_000, 'final', null)).toBe(200_000);
  });
});
