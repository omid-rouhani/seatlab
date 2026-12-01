# Postman

[API contract](../api-contract.md) | [Local setup](../setup.md)

The collection exercises the API through a real session cookie, a successful reservation, an exact replay, a payload conflict, origin rejection, and sign-out. It does not reset inventory.

## Import and configure

Import both files into the Postman desktop application:

- [SeatLab.postman_collection.json](SeatLab.postman_collection.json)
- [SeatLab.local.postman_environment.json](SeatLab.local.postman_environment.json)

Select **SeatLab Local**. Set `customerAPassword` as a local value from `SEED_CUSTOMER_A_PASSWORD` in your private `apps/api/.env.auth-seed` file. The supplied environment deliberately contains no password. The second account's variables are available for separate manual checks.

| Variable            | Local value               | Purpose                             |
| ------------------- | ------------------------- | ----------------------------------- |
| `baseUrl`           | `http://127.0.0.1:3001`   | Nest API; no trailing slash         |
| `webOrigin`         | `http://127.0.0.1:3000`   | Must exactly match API `WEB_ORIGIN` |
| `cookieName`        | `seatlab.sid`             | Local HTTP cookie name              |
| `customerAEmail`    | `customer-a@seatlab.test` | Seeded account                      |
| `customerAPassword` | Set locally               | Password for that account           |

Complete the database setup and start the API first. Leave **Disable cookie jar** off in request settings. The collection uses **No Auth** because it does not generate an `Authorization` header; the cookie jar still sends the session cookie.

Use `127.0.0.1` consistently. `localhost` is a different cookie host. The browser and Postman also have separate cookie jars unless explicitly synchronized.

Do not share or commit a populated environment export. Marking a variable sensitive masks its display; it is not a substitute for secret storage or access control.

## Run the sequence

Send requests in order and inspect **Test Results**, or run the collection once with the Runner.

| Request | Operation                             | Expected result                                       |
| ------- | ------------------------------------- | ----------------------------------------------------- |
| 00      | API liveness                          | `200`, `seatlab-api`                                  |
| 01      | Sign in as account A                  | `200`, public user projection and session cookie      |
| 02      | Read `/me`                            | `200`, the signed-in user                             |
| 03      | Find the seeded workshop              | `200`, save `workshopId`                              |
| 04      | Reserve one seat                      | `201`, save the receipt and key                       |
| 05      | Repeat the exact request              | `201`, identical body and replay header `true`        |
| 06      | Change quantity with the same key     | `409 IDEMPOTENCY_KEY_REUSED`                          |
| 07      | Send a foreign Origin with the cookie | `403`                                                 |
| 08      | Read `/me` again                      | `200`, the blocked request did not revoke the session |
| 09      | Sign out                              | `204`, empty body                                     |
| 10      | Read `/me` after sign-out             | `401`                                                 |
| 11      | Reserve after sign-out                | `401`                                                 |
| 12      | Repeat sign-out                       | `204`                                                 |
| 13      | Sign in with a wrong password         | `401 INVALID_CREDENTIALS`                             |
| 14      | Sign in with an unknown account       | Same public error shape as request 13                 |

A fresh request 04 consumes one real seat. Re-running it with the retained key can correctly return `Idempotency-Replayed: true`. If the workshop is full, the capacity-conflict response is correct and the success assertion will fail; this is not an authentication failure.

Repeated sign-ins can reach `429`. Allow the throttle interval to expire before re-running the sequence. The collection does not change the API's limits to make tests pass.

## Keep retry state intact

The first reservation request creates `reservationKey` only when it is empty. It also remembers the actor ID and refuses to reuse that pending attempt under a different account. The collection keeps the original response so a replay can compare the whole body, not only the reservation ID.

After a timeout, keep the key, workshop and quantity unchanged. For an intentional new reservation after the earlier result is settled, clear only the collection's `reservationKey`; the next request creates another logical operation and clears the previous local receipt variables. It does not delete the previous database reservation.

Pre-request scripts serialize credentials with `JSON.stringify`, so quotes or backslashes in a password remain valid JSON. Missing prerequisites cause `pm.execution.skipRequest()` to stop the request. Scripts do not print passwords or session tokens.

## Verify revocation with a copied cookie

A `401` with an empty cookie jar does not by itself prove server-side revocation. To check that property:

1. Sign in and confirm `/me` returns `200`.
2. Open **Cookies**, find `seatlab.sid` for `127.0.0.1`, and privately keep its value for this check.
3. Sign out and confirm `204`.
4. Put the exact old value back in the cookie manager with the same name and `Path=/`.
5. Request `/api/auth/me`. The expected response is `401` even though the old cookie is sent.
6. Delete the old cookie and the temporary note, then sign in again for further checks.

Do not combine a manually written Cookie header with the cookie jar or create duplicate cookie names at different paths; that makes the request ambiguous.

## What this collection cannot prove

Postman is not a browser. Its cookie manager does not reproduce every browser rule for SameSite, HttpOnly or cookie-name prefixes. Attribute assertions verify the response text, while browser behavior requires separate browser checks.

The foreign-Origin request tests the server's rejection path. A non-browser client can choose its own Origin header; origin validation is not an API authentication mechanism. The wrong-password comparison verifies public status and body, not identical wall-clock response times.

The Runner is useful for this functional sequence. It does not create a reliable simultaneous-load test or establish a production latency percentile. Concurrent booking behavior belongs to the HTTP integration suite, and performance measurements need a defined workload and environment.

## References

- [Postman variable scopes and values](https://learning.postman.com/docs/use/send-requests/variables/variables/)
- [Postman cookie management](https://learning.postman.com/docs/use/send-requests/response-data/cookies/)
- [Postman variable scripting API](https://learning.postman.com/docs/tests-and-scripts/write-scripts/postman-sandbox-reference/pm-variables/)
