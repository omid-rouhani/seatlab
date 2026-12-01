-- This script deliberately violates a CHECK; continue so ROLLBACK still runs.
\set ON_ERROR_STOP off
\set VERBOSITY verbose

BEGIN;

INSERT INTO app.workshops (slug, title, capacity, available)
VALUES ('seatlab-invalid-example-available', 'Invalid available demo', 1, -1);

ROLLBACK;

\set ON_ERROR_STOP on
\set VERBOSITY default

SELECT count(*) AS invalid_demo_rows
FROM app.workshops
WHERE slug = 'seatlab-invalid-example-available';
