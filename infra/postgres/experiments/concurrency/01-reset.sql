\set ON_ERROR_STOP on

BEGIN;

-- Finish both interactive transactions before resetting only these scenarios.
DELETE FROM seatlab_experiments.claims
WHERE scenario IN ('unsafe', 'safe', 'rollback');

UPDATE seatlab_experiments.inventory
SET capacity = 1, available = 1
WHERE scenario IN ('unsafe', 'safe', 'rollback');

COMMIT;
