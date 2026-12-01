# Future directions

[Documentation index](README.md)

These are possible extensions. They are not part of the implemented feature set and should be added only when a concrete requirement creates a useful boundary.

| Requirement                                    | Candidate change                                                                         | Question to settle first                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A catalog larger than the current bounded list | Keyset pagination, then PostgreSQL full-text search with a suitable GIN index            | Which fields and languages are searchable, and what ranking is useful?           |
| A payment provider confirms an external charge | Payment records, verified webhook signatures, event deduplication and a state machine    | When does a seat become held, paid, expired, or released?                        |
| Notifications must survive a process crash     | Transactional outbox, a delivery worker and idempotent consumers                         | What delivery delay is acceptable and how will failures be observed?             |
| Work crosses independently deployed services   | Versioned messages, an inbox, and a saga with explicit compensation                      | Which service owns each state transition, and can compensation actually undo it? |
| Multiple API instances handle public traffic   | Shared throttling storage, trusted-proxy configuration and per-client limits             | How is the real client identity established without trusting spoofed headers?    |
| Repeated catalog reads become expensive        | Measured cache-aside storage, expiry jitter and single-flight regeneration               | What staleness is acceptable, and who invalidates the data after a booking?      |
| Public account creation                        | Verified registration, recovery, password changes, session management and abuse controls | What account lifecycle and support process does the product promise?             |
| Reservation cancellation                       | A separate idempotent cancellation command and transactional seat release                | Which states allow cancellation, and how are repeated requests handled?          |
| File attachments become a product requirement  | Direct multipart object-storage uploads, bounded signing and verification                | Which content is accepted, and when is a completed upload safe to publish?       |

NATS JetStream and Redis would support some of these requirements, but adding them now would not strengthen the local PostgreSQL reservation transaction. The first step for each extension is to state its invariant, design a failure case, and decide how recovery works.

An outbox cannot make a remote payment and a local database commit atomic. A saga coordinates separate state changes and compensating actions; it does not provide the rollback semantics of the transaction used by the current reservation path.
