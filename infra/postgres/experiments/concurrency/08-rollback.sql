-- The intentional CHECK failure must still be followed by ROLLBACK.
\set ON_ERROR_STOP off

BEGIN;

UPDATE seatlab_experiments.inventory
SET available = available - 1
WHERE scenario = 'rollback' AND available >= 1
RETURNING old.available AS before, new.available AS after;

-- A successful counter update is undone when this subsequent write fails.
INSERT INTO seatlab_experiments.claims (scenario, buyer, quantity)
VALUES ('rollback', 'failure-demo', 0);

ROLLBACK;

\set ON_ERROR_STOP on

SELECT scenario, available
FROM seatlab_experiments.inventory
WHERE scenario = 'rollback';

SELECT count(*) AS claim_rows
FROM seatlab_experiments.claims
WHERE scenario = 'rollback';
