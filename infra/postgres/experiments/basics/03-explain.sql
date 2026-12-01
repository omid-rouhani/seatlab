\set ON_ERROR_STOP on

-- ANALYZE executes this SELECT; it does not just estimate a plan.
EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM app.workshops
ORDER BY id ASC
LIMIT 20;
