\set ON_ERROR_STOP on

-- The client-side value can be stale. The row CHECK alone will not detect it.
UPDATE seatlab_experiments.inventory
SET available = :'seen'::integer - 1
WHERE scenario = 'unsafe'
RETURNING old.available AS before, new.available AS after;

INSERT INTO seatlab_experiments.claims (scenario, buyer, quantity)
VALUES ('unsafe', 'A', 1);

-- Leave this transaction open. Start B's write, then COMMIT in session A.
