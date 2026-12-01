\set ON_ERROR_STOP on

-- All writes are rolled back; the seeded catalog is unchanged.
BEGIN;

WITH sample AS (
  SELECT uuidv7() AS id
)
SELECT id, uuid_extract_version(id) AS version
FROM sample;

INSERT INTO app.workshops (slug, title, capacity, available)
VALUES ('seatlab-returning-example', 'RETURNING demo', 1, 1)
RETURNING id;

-- Test availability and subtract from the current row in the same statement.
UPDATE app.workshops
SET available = available - 1
WHERE slug = 'seatlab-returning-example'
  AND available > 0
RETURNING old.available AS before, new.available AS after;

-- A second attempt returns zero rows. That is an outcome, not a SQL error.
UPDATE app.workshops
SET available = available - 1
WHERE slug = 'seatlab-returning-example'
  AND available > 0
RETURNING old.available AS before, new.available AS after;

ROLLBACK;

SELECT count(*) AS remaining_demo_rows
FROM app.workshops
WHERE slug = 'seatlab-returning-example';
