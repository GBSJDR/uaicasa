-- UaiCasa — 0005: pagamentos pelo C6 Bank (Pix cob)
alter table payments drop constraint if exists payments_gateway_check;
alter table payments add constraint payments_gateway_check check (gateway in ('asaas', 'mercadopago', 'manual', 'c6'));
create index if not exists payments_pending_c6 on payments (created_at) where gateway = 'c6' and status = 'pending';
