\set ON_ERROR_STOP on

BEGIN;

-- Keep each maintenance transaction small. Skip rows another worker has locked.
WITH expired AS (
  SELECT id
  FROM app.auth_sessions
  WHERE expires_at <= statement_timestamp()
  ORDER BY expires_at, id
  LIMIT 500
  FOR UPDATE SKIP LOCKED
)
DELETE FROM app.auth_sessions AS session
USING expired
WHERE session.id = expired.id
RETURNING session.id;

COMMIT;
