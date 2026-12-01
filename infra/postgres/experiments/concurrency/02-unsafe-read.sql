\set ON_ERROR_STOP on

BEGIN ISOLATION LEVEL READ COMMITTED;

-- Run in both sessions before either write. A plain SELECT takes no row lock.
SELECT available AS seen
FROM seatlab_experiments.inventory
WHERE scenario = 'unsafe'
\gset

-- gset executes the preceding query and stores its result as a psql variable.

\echo observed available: :seen
