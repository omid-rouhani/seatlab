\set ON_ERROR_STOP on
\getenv migrator_password SEATLAB_MIGRATOR_PASSWORD
\getenv app_password SEATLAB_APP_PASSWORD

BEGIN;

SELECT 'CREATE ROLE seatlab_migrator'
WHERE NOT EXISTS (
  SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'seatlab_migrator'
)
\gexec

SELECT 'CREATE ROLE seatlab_app'
WHERE NOT EXISTS (
  SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'seatlab_app'
)
\gexec

ALTER ROLE seatlab_migrator WITH
  LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS
  PASSWORD :'migrator_password';

ALTER ROLE seatlab_app WITH
  LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS
  PASSWORD :'app_password';

REVOKE ALL ON DATABASE seatlab FROM PUBLIC;
GRANT CONNECT ON DATABASE seatlab TO seatlab_migrator, seatlab_app;
GRANT CREATE ON DATABASE seatlab TO seatlab_migrator;

REVOKE ALL ON SCHEMA public FROM PUBLIC;

ALTER ROLE seatlab_migrator IN DATABASE seatlab SET search_path = pg_catalog;
ALTER ROLE seatlab_app IN DATABASE seatlab SET search_path = pg_catalog;

COMMIT;

\unset migrator_password
\unset app_password
