\set ON_ERROR_STOP on

BEGIN;

GRANT USAGE ON SCHEMA app TO seatlab_app;
REVOKE ALL ON TABLE app.workshops, app.idempotency_requests, app.reservations FROM seatlab_app;
GRANT SELECT ON TABLE app.workshops TO seatlab_app;
GRANT UPDATE (available) ON TABLE app.workshops TO seatlab_app;

GRANT SELECT, INSERT ON TABLE app.idempotency_requests, app.reservations TO seatlab_app;
GRANT UPDATE (status_code, response_body) ON TABLE app.idempotency_requests TO seatlab_app;

REVOKE ALL ON TABLE app.users, app.auth_sessions FROM seatlab_app;
GRANT SELECT (id, email, display_name, password_hash, enabled)
  ON TABLE app.users TO seatlab_app;
GRANT SELECT, INSERT, DELETE ON TABLE app.auth_sessions TO seatlab_app;
GRANT UPDATE (last_active_at) ON TABLE app.auth_sessions TO seatlab_app;

COMMIT;
