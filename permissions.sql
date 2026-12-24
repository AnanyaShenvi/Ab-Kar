-- Run once after schema.sql, using an owner account.
create role cab_runtime nologin nosuperuser nobypassrls;
grant usage on schema cab to cab_runtime;
grant select,insert,update,delete on all tables in schema cab to cab_runtime;
revoke insert,update,delete on cab.environment,cab.admins from cab_runtime;
-- Grant cab_runtime to a dedicated non-owner login provisioned separately.
-- Keep cab out of the Supabase Data API exposed schemas.
revoke all on schema cab from anon,authenticated;
revoke all on all tables in schema cab from anon,authenticated;
