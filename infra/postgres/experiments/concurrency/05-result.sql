\set ON_ERROR_STOP on

-- Compare recorded claims with the inventory counter to expose lost updates.
SELECT
  i.scenario,
  i.capacity,
  i.available,
  count(c.id) AS claim_rows,
  coalesce(sum(c.quantity), 0) AS claimed_units,
  i.capacity - i.available AS claimed_by_counter
FROM seatlab_experiments.inventory AS i
LEFT JOIN seatlab_experiments.claims AS c ON c.scenario = i.scenario
GROUP BY i.scenario, i.capacity, i.available
ORDER BY i.scenario;
