# Health smoke check

This script sends a small amount of traffic to `/api/health`: one virtual user for 20 seconds, with a half-second pause between iterations. It checks the response status and the `seatlab-api` payload and demonstrates a p95 threshold. It does not measure booking throughput or database latency.

## Install k6

k6 is a separate command-line executable, not an npm dependency. Use the [official installation guide](https://grafana.com/docs/k6/latest/set-up/install-k6/). A verified standalone version for this repository is **k6 2.4.0**.

On Windows with Windows Package Manager:

```powershell
winget install k6 --source winget
k6 version
```

On Linux, install the official package for your distribution or download the matching binary from the [Grafana k6 releases](https://github.com/grafana/k6/releases). Keep the version recorded when comparing runs.

## Run

Start the API, then use a second terminal at the repository root:

```sh
pnpm test:smoke
```

The default target is `http://127.0.0.1:3001`. The following command is also valid in PowerShell and bash and saves a machine-readable summary:

```sh
k6 run --no-usage-report --summary-export health-smoke.json tests/performance/health-smoke.js
```

`health-smoke.json` is ignored by Git. Set `BASE_URL` only when testing an environment you operate. For example:

```sh
k6 run --no-usage-report -e BASE_URL=http://127.0.0.1:3001 tests/performance/health-smoke.js
```

## Interpret the result

| Metric              | Meaning                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `checks`            | Fraction of explicit response assertions that passed; required to be 100%                           |
| `http_req_failed`   | Fraction of requests considered failed by k6; required to be 0%                                     |
| `http_req_duration` | Time spent sending the request, waiting for the response, and receiving it                          |
| `p(95)`             | The 95th percentile of recorded request durations; distinct from the average or the slowest request |
| `http_reqs`         | Number of HTTP requests actually completed by the test                                              |

The configured `p(95)<500` is an illustrative local gate, not a measured production service-level objective. A run fails with a nonzero exit code if any threshold is violated.

A cold run begins after process startup with new connections and runtime state. A warm run follows previous traffic. This short smoke script does not split those conditions into separate datasets. For a capacity study, design a representative authenticated workload, define the arrival rate, warm-up period, realistic data and failure budget, and report the hardware and topology before comparing percentiles.

References: [k6 thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [metrics](https://grafana.com/docs/k6/latest/using-k6/metrics/), [smoke testing](https://grafana.com/docs/k6/latest/testing-guides/test-types/smoke-testing/).
