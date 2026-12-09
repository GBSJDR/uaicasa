-- UaiCasa — 0007: configuração do WhatsApp (Evolution API) editável pelo painel, como no GB Consórcio.
-- Só o servidor (service_role) lê: RLS ligado e nenhuma política para anon/authenticated.
create table if not exists whatsapp_config (
  id              int primary key default 1 check (id = 1),
  evolution_url   text,
  evolution_key   text,
  instance        text not null default 'uaicasa',
  notify_numbers  text,            -- números que recebem os avisos, separados por vírgula
  updated_at      timestamptz not null default now()
);
alter table whatsapp_config enable row level security;
revoke all on whatsapp_config from anon, authenticated;
insert into whatsapp_config (id, evolution_url, instance, notify_numbers)
values (1, 'http://187.77.34.42:8080', 'uaicasa', '5532998230001,5532999815005')
on conflict (id) do nothing;
