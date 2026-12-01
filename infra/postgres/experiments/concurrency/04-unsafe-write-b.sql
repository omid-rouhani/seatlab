\set ON_ERROR_STOP on

-- Waits for A, then overwrites with the same stale value read earlier.
UPDATE seatlab_experiments.inventory
SET available = :'seen'::integer - 1
WHERE scenario = 'unsafe'
RETURNING old.available AS before, new.available AS after;

INSERT INTO seatlab_experiments.claims (scenario, buyer, quantity)
VALUES ('unsafe', 'B', 1);

COMMIT;
