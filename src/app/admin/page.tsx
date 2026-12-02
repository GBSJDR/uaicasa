import type { Metadata } from 'next';
import AdminDashboard from './AdminDashboard';
import { OVERRIDES, PROPERTY, RULES, demoBookings, demoExpenses, demoHolds } from '@/lib/data/demo';
import { addDays } from '@/lib/domain/dates';
import type { PricingAdmin } from '@/lib/admin/pricing';
import { isDemoMode } from '@/lib/data/repository';
import { requireAdmin } from '@/lib/admin/auth';
import { loadAdminData } from '@/lib/admin/data';
import { loadPricingAdmin } from '@/lib/admin/pricing';
import { todayInSaoPaulo } from '@/lib/domain/dates';

export const metadata: Metadata = { title: 'Painel — UaiCasa', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (isDemoMode()) {
    const today = todayInSaoPaulo();
    return (
      <AdminDashboard live={false} userName="Demonstração" today={today} property={PROPERTY}
        bookings={demoBookings(today)} expenses={demoExpenses(today)} holds={demoHolds(today)} overrides={OVERRIDES}
        pricing={demoPricing()} />
    );
  }
  const user = await requireAdmin();
  const [data, pricing] = await Promise.all([loadAdminData(), loadPricingAdmin()]);
  return <AdminDashboard live userName={user.name} pricing={pricing} {...data} />;
}

/** Painel de preços com os dados de demonstração (salvar exige banco real). */
function demoPricing(): PricingAdmin {
  const r = (c: number | null | undefined) => (c == null ? null : c / 100);
  return {
    settings: { id: PROPERTY.id, maxGuestsStay: PROPERTY.maxGuestsStay, maxGuestsEvent: PROPERTY.maxGuestsEvent,
      defaultMinNights: PROPERTY.defaultMinNights, eventMinLeadDays: PROPERTY.eventMinLeadDays, checkinTime: PROPERTY.checkinTime,
      checkoutTime: PROPERTY.checkoutTime, eventStartTime: PROPERTY.eventStartTime, eventEndTime: PROPERTY.eventEndTime, loudMusicUntil: PROPERTY.loudMusicUntil },
    rules: (['stay', 'event'] as const).map((m) => ({ id: m, mode: m, base: RULES[m].basePriceCents / 100, weekend: r(RULES[m].weekendPriceCents),
      cleaning: RULES[m].cleaningFeeCents / 100, deposit: RULES[m].securityDepositCents / 100, included: RULES[m].includedGuests,
      extraGuest: RULES[m].extraGuestFeeCents / 100, extraHour: RULES[m].extraHourFeeCents / 100, percentNow: RULES[m].depositPercentDueNow })),
    overrides: OVERRIDES.map((o, i) => ({ id: String(i), label: o.label, scope: o.scope, from: o.from, until: addDays(o.to, -1),
      price: r(o.priceCents), multiplier: o.priceMultiplier ?? null, delta: r(o.priceDeltaCents), minNights: o.minNights ?? null,
      closedToArrival: !!o.closedToArrival, eventsAllowed: o.eventsAllowed !== false, priority: o.priority ?? 0 })),
  };
}
