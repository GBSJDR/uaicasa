-- UaiCasa — 0004: data especial com acréscimo/desconto em R$ sobre a tarifa do dia
alter table calendar_pricing add column if not exists price_delta_cents int;

alter table calendar_pricing drop constraint if exists calendar_pricing_check;
alter table calendar_pricing add constraint calendar_pricing_check check (
  price_cents is not null or price_multiplier is not null or price_delta_cents is not null
  or min_nights is not null or closed_to_arrival or not events_allowed
);
