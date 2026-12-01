\set ON_ERROR_STOP on

SELECT current_user, current_database();

SELECT
  has_database_privilege(current_user, current_database(), 'CREATE') AS can_create_schema,
  has_database_privilege(current_user, current_database(), 'TEMP') AS can_create_temp_table,
  has_schema_privilege(current_user, 'app', 'USAGE') AS can_use_app_schema,
  has_schema_privilege(current_user, 'app', 'CREATE') AS can_create_app_table,
  has_table_privilege(current_user, 'app.workshops', 'SELECT') AS can_read_workshops,
  has_table_privilege(current_user, 'app.workshops', 'INSERT') AS can_insert_workshops,
  has_table_privilege(current_user, 'app.workshops', 'UPDATE') AS can_update_workshops,
  has_table_privilege(current_user, 'app.workshops', 'DELETE') AS can_delete_workshops;

-- A false table-wide UPDATE does not exclude an allowed column-level UPDATE.
SELECT
  has_column_privilege(current_user, 'app.workshops', 'available', 'UPDATE') AS can_update_available,
  has_column_privilege(current_user, 'app.workshops', 'capacity', 'UPDATE') AS can_update_capacity,
  has_column_privilege(current_user, 'app.users', 'password_hash', 'SELECT') AS can_verify_password,
  has_column_privilege(current_user, 'app.users', 'password_hash', 'UPDATE') AS can_change_password,
  has_column_privilege(current_user, 'app.auth_sessions', 'last_active_at', 'UPDATE') AS can_touch_session,
  has_column_privilege(current_user, 'app.auth_sessions', 'expires_at', 'UPDATE') AS can_extend_session;

-- Inspection must also fail CI when the effective privilege contract drifts.
DO $verify$
BEGIN
  IF (
    current_user = 'seatlab_app'
    AND NOT has_database_privilege(current_user, current_database(), 'CREATE')
    AND NOT has_database_privilege(current_user, current_database(), 'TEMP')
    AND has_schema_privilege(current_user, 'app', 'USAGE')
    AND NOT has_schema_privilege(current_user, 'app', 'CREATE')
    AND has_table_privilege(current_user, 'app.workshops', 'SELECT')
    AND NOT has_table_privilege(current_user, 'app.workshops', 'INSERT')
    AND NOT has_table_privilege(current_user, 'app.workshops', 'UPDATE')
    AND NOT has_table_privilege(current_user, 'app.workshops', 'DELETE')
    AND has_column_privilege(current_user, 'app.workshops', 'available', 'UPDATE')
    AND NOT has_column_privilege(current_user, 'app.workshops', 'capacity', 'UPDATE')
    AND has_column_privilege(current_user, 'app.users', 'password_hash', 'SELECT')
    AND NOT has_column_privilege(current_user, 'app.users', 'password_hash', 'UPDATE')
    AND has_column_privilege(current_user, 'app.auth_sessions', 'last_active_at', 'UPDATE')
    AND NOT has_column_privilege(current_user, 'app.auth_sessions', 'expires_at', 'UPDATE')
  ) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'Runtime database privilege contract violated';
  END IF;
END
$verify$;

SELECT id, title, capacity, available, created_at
FROM app.workshops
ORDER BY id
LIMIT 20;
