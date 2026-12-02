/**
 * Parcelamento no cartão (mesmas taxas cadastradas no Gestão à Vista).
 * - Até `absorbUpTo` parcelas: o cliente paga o valor normal e o UaiCasa absorve as taxas.
 * - Acima disso: o valor é recalculado para repassar as taxas (crédito parcelado,
 *   taxa fixa e antecipação D+2), de modo que o UaiCasa receba o valor cheio.
 */
export interface CardRates {
  creditSpotPct: number; // crédito à vista (1x) — %
  creditInstallmentPct: number; // crédito parcelado (2x+) — %
  anticipationMonthlyPct: number; // antecipação ao mês (D+2) — %
  fixedFeeCents: number; // taxa fixa por transação
  maxInstallments: number;
  absorbUpTo: number; // até quantas parcelas sem juros para o cliente
}

export const DEFAULT_CARD_RATES: CardRates = {
  creditSpotPct: 2.99,
  creditInstallmentPct: 3.49,
  anticipationMonthlyPct: 2,
  fixedFeeCents: 49,
  maxInstallments: 10,
  absorbUpTo: 3,
};

/** Fração do valor bruto que fica com o lojista após taxas + antecipação de todas as parcelas */
export function netFactor(n: number, r: CardRates): number {
  const mdr = (n === 1 ? r.creditSpotPct : r.creditInstallmentPct) / 100;
  // parcela i é recebida no mês i; antecipar custa i × taxa mensal → média (n+1)/2 meses
  const anticipation = n === 1 ? r.anticipationMonthlyPct / 100 : ((r.anticipationMonthlyPct / 100) * (n + 1)) / 2;
  return 1 - mdr - anticipation;
}

export interface InstallmentOption {
  n: number;
  installmentCents: number;
  totalCents: number; // o que o cliente paga
  netCents: number; // o que o UaiCasa recebe (estimado, já antecipado)
  withInterest: boolean;
}

export function installmentOption(valueCents: number, n: number, r: CardRates = DEFAULT_CARD_RATES): InstallmentOption {
  const f = netFactor(n, r);
  const withInterest = n > r.absorbUpTo;
  // repasse: total tal que total × f − taxa fixa = valor cheio
  const total = withInterest ? Math.ceil((valueCents + r.fixedFeeCents) / f) : valueCents;
  // arredonda a parcela para cima e ajusta o total para fechar exato
  const installment = Math.ceil(total / n);
  const totalCents = withInterest ? installment * n : total;
  return {
    n,
    installmentCents: withInterest ? installment : Math.round(total / n),
    totalCents,
    netCents: Math.floor(totalCents * f - r.fixedFeeCents),
    withInterest,
  };
}

export function installmentOptions(valueCents: number, r: CardRates = DEFAULT_CARD_RATES): InstallmentOption[] {
  return Array.from({ length: r.maxInstallments }, (_, i) => installmentOption(valueCents, i + 1, r));
}
