/** Ajuste manual de preço feito pelo anfitrião sobre a cotação do sistema. */
export type AdjustKind = 'none' | 'pct_up' | 'pct_down' | 'add' | 'sub' | 'final';

export function applyAdjustment(baseCents: number, kind: AdjustKind, value: number | null): number {
  const v = value ?? 0;
  if (!Number.isFinite(v) || v < 0) return baseCents;
  let out = baseCents;
  switch (kind) {
    case 'pct_up': out = baseCents * (1 + v / 100); break;
    case 'pct_down': out = baseCents * (1 - Math.min(v, 100) / 100); break;
    case 'add': out = baseCents + v * 100; break;
    case 'sub': out = baseCents - v * 100; break;
    case 'final': out = value == null ? baseCents : v * 100; break;
  }
  return Math.max(0, Math.round(out));
}
