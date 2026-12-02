-- UaiCasa — 0006: sincronização de calendário (iCal) com Airbnb/Booking
create unique index if not exists occupancy_ical_uid on occupancy (property_id, external_uid) where kind = 'ical_import';
alter table ical_feeds add column if not exists last_conflicts text;
create unique index if not exists ical_feeds_property_channel on ical_feeds (property_id, channel);
insert into ical_feeds (property_id, channel)
select id, 'airbnb' from properties where slug = 'uaicasa'
on conflict do nothing;
