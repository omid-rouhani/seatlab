\set ON_ERROR_STOP on

BEGIN ISOLATION LEVEL READ COMMITTED;

-- After waiting for A, PostgreSQL rechecks available >= 1 on the updated row.
WITH taken AS (
  UPDATE seatlab_experiments.inventory
  SET available = available - 1
  WHERE scenario = 'safe' AND available >= 1
  RETURNING scenario
)
INSERT INTO seatlab_experiments.claims (scenario, buyer, quantity)
SELECT scenario, 'B', 1 FROM taken
RETURNING id, scenario, buyer;

COMMIT;
