begin;
alter table cab.users alter column phone drop not null;
alter table cab.users add column if not exists email text;
alter table cab.sessions add column if not exists refresh_digest text unique;
alter table cab.sessions add column if not exists refresh_until bigint;
commit;
