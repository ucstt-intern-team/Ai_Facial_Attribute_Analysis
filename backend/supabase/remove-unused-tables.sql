-- Run after deploying the face service that uses its built-in configuration.
-- These tables contain legacy settings and benchmark history. Dropping them deletes their data.
-- No CASCADE is used, so PostgreSQL stops if other objects depend on a table.
drop table if exists public.app_settings;
drop table if exists public.face_model_benchmark_runs;
drop table if exists public.face_system_settings;
