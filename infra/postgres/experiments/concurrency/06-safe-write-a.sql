\set ON_ERROR_STOP on

BEGIN ISOLATION LEVEL READ COMMITTED;

-- A data-modifying CTE inserts a claim only for a successfully decremented row.
WITH taken AS (
  UPDATE seatlab_experiments.inventory
  SET available = available - 1
  WHERE scenario = 'safe' AND available >= 1
  RETURNING scenario
)
INSERT INTO seatlab_experiments.claims (scenario, buyer, quantity)
SELECT scenario, 'A', 1 FROM taken
RETURNING id, scenario, buyer;

-- Leave this transaction open. Start B's write, then COMMIT in session A.
