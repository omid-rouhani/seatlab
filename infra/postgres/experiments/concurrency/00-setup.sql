\set ON_ERROR_STOP on

BEGIN;

-- Keep demonstration data separate from app tables and runtime permissions.
CREATE SCHEMA IF NOT EXISTS seatlab_experiments;

CREATE TABLE IF NOT EXISTS seatlab_experiments.inventory (
  scenario text PRIMARY KEY,
  capacity integer NOT NULL CHECK (capacity > 0),
  available integer NOT NULL,
  CONSTRAINT inventory_available_valid CHECK (available BETWEEN 0 AND capacity)
);

CREATE TABLE IF NOT EXISTS seatlab_experiments.claims (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  scenario text NOT NULL REFERENCES seatlab_experiments.inventory (scenario),
  buyer text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0)
);

INSERT INTO seatlab_experiments.inventory (scenario, capacity, available)
VALUES ('unsafe', 1, 1), ('safe', 1, 1), ('rollback', 1, 1)
ON CONFLICT (scenario) DO NOTHING;

COMMIT;
