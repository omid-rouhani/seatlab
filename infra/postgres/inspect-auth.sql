\set ON_ERROR_STOP on

-- Read public account metadata only; never display password hashes or session tokens.
SELECT id, email, display_name, enabled,
       uuid_extract_version(id) AS uuid_version
FROM app.users
ORDER BY email;

-- An aggregate demonstrates storage format without leaking token hashes.
SELECT count(*) AS session_rows,
       min(char_length(token_hash)) AS min_hash_length,
       max(char_length(token_hash)) AS max_hash_length
FROM app.auth_sessions;

-- Read one known metadata property; it is not an authorization claim.
SELECT id, user_id, metadata ->> 'method' AS sign_in_method,
       expires_at, last_active_at
FROM app.auth_sessions
ORDER BY expires_at;
