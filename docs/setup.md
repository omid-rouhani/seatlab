# Local setup

[Project overview](../README.md) | [معرفی فارسی](../README.fa.md) | [Postman](postman/README.md)

The development environment runs PostgreSQL in Docker and NestJS and Next.js on the host. Source edits use the frameworks' watch modes, without a container rebuild or a bind-mounted `node_modules` directory. The repository does not currently include application Dockerfiles.

## Prerequisites

| Tool    | Required setup                                                                                                      |
| ------- | ------------------------------------------------------------------------------------------------------------------- |
| Node.js | 26.13.0; use the [official archive](https://nodejs.org/en/download/archive/v26.13.0) or an existing version manager |
| pnpm    | 12.18.0; install with the command below                                                                             |
| Git     | A current Git installation; [Git for Windows](https://git-scm.com/install/windows) on Windows                       |
| Docker  | A running Linux-container engine and the `docker compose` plugin                                                    |
| Editor  | VS Code or another editor that preserves LF line endings                                                            |

```sh
npm install --global pnpm@12.18.0
node --version
pnpm --version
git --version
docker version
docker compose version
```

The first two version checks should print `v26.13.0` and `12.18.0`. `docker version` must show both a client and a server. These commands do not require Nest or Next to be installed globally; the workspace uses their local CLI versions.

`npm` is used only to install the pinned package manager. Use `pnpm` for dependency and script commands inside the repository. Do not create an additional `package-lock.json` with `npm install`.

## Docker on Windows

If Docker Desktop is already running Linux containers, continue to the clone step. Otherwise, use the [official Docker Desktop for Windows installer](https://docs.docker.com/desktop/setup/install/windows-install/), choose a supported Linux-container backend, and finish any requested restart. WSL 2 is a suitable default; its prerequisites are described in the same installation guide.

Open a new PowerShell terminal after installation and run:

```powershell
docker version
docker compose version
docker info --format '{{.OSType}}'
```

The final result must be `linux`. Run the project commands in a regular terminal, not from `C:\Windows\System32`. Docker Desktop must remain running while the local database is in use.

## Docker on Linux

Use the official installation guide for your distribution: [Ubuntu](https://docs.docker.com/engine/install/ubuntu/), [Debian](https://docs.docker.com/engine/install/debian/), or [Fedora](https://docs.docker.com/engine/install/fedora/). Their package repositories are different; do not use Ubuntu's repository on another distribution.

For a supported, clean Ubuntu installation without an existing conflicting Docker installation, the repository-based setup is:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -d -m 0755 /etc/apt/keyrings
sudo curl --fail --silent --show-error --location https://download.docker.com/linux/ubuntu/gpg --output /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl start docker
sudo docker run --rm hello-world
```

The project scripts invoke `docker` as your current user. Configure [rootless Docker](https://docs.docker.com/engine/security/rootless/) or follow the [Linux post-installation guide](https://docs.docker.com/engine/install/linux-postinstall/) before continuing. If you choose the Docker group, membership grants root-equivalent control of the daemon:

```bash
sudo usermod -aG docker "$(id -un)"
```

Sign out and sign back in, then confirm `docker version` and `docker compose version` work without `sudo`. Do not run the repository's pnpm commands with `sudo` to work around daemon permissions.

## 1. Clone the repository

Choose one environment and keep its Node installation, dependencies, and shell together. A Windows checkout and a Linux/WSL checkout should have separate `node_modules` directories.

### Windows PowerShell

Ensure `D:\Projects` exists, then run:

```powershell
git clone https://github.com/omid-rouhani/seatlab.git D:\Projects\seatlab
Set-Location D:\Projects\seatlab
```

### Linux or WSL

```bash
mkdir -p ~/Projects
git clone https://github.com/omid-rouhani/seatlab.git ~/Projects/seatlab
cd ~/Projects/seatlab
```

The following commands run at the repository root in either environment. If the source was supplied as a local Git bundle, clone that bundle first and continue from the resulting checkout instead of the remote clone above.

## 2. Install dependencies and create local configuration

```sh
pnpm install --frozen-lockfile
pnpm setup:local
```

`--frozen-lockfile` installs the versions already reviewed in `pnpm-lock.yaml` and fails if manifests and lockfile disagree. Installation also runs the repository's `prepare` script to configure Husky in a Git checkout.

The setup helper creates five ignored environment files with independently generated database and account credentials. It prints paths and status, not password values.

| File                      | Purpose                                                                        |
| ------------------------- | ------------------------------------------------------------------------------ |
| `.env`                    | Docker database port and administrative, migration, and runtime role passwords |
| `apps/api/.env`           | Runtime database connection, application mode, and trusted web origin          |
| `apps/api/.env.migration` | Migration-role database connection                                             |
| `apps/api/.env.auth-seed` | Development account passwords and seed mode                                    |
| `apps/web/.env.local`     | Server-only API URL and public web origin                                      |

When all five files already exist, the helper reports that configuration is unchanged. When only some exist, it stops and asks you to restore the missing files. It does not silently rotate one credential or overwrite a working configuration.

### Use another PostgreSQL host port

If port 5432 is already occupied, use this **instead of the first `setup:local` invocation**, before environment files exist:

```sh
pnpm setup:local --port 55432
```

This sets `POSTGRES_PORT` and both database connection URLs consistently. PostgreSQL still listens on port 5432 inside its container. Running the helper again with a different port does not modify existing files; an existing setup requires a deliberate coordinated edit of those three values.

## 3. Prepare PostgreSQL

```sh
pnpm db:setup
```

The script performs these ordered steps:

| Step      | Command             | Result                                                        |
| --------- | ------------------- | ------------------------------------------------------------- |
| Start     | `pnpm db:up`        | Start PostgreSQL and wait for its health check                |
| Bootstrap | `pnpm db:bootstrap` | Create or reconcile the application roles                     |
| Migrate   | `pnpm db:migrate`   | Apply the committed schema migrations                         |
| Seed      | `pnpm db:seed`      | Insert the local workshop and initialize development accounts |
| Grant     | `pnpm db:grant`     | Apply the API's explicit runtime privileges                   |
| Verify    | `pnpm db:verify`    | Check the runtime role and its permitted access               |

Migration must precede runtime grants because the grants refer to objects created by the migrations. Do not manually create an empty `app` schema as a substitute for running migrations.

Re-running setup does not reset workshop availability or replace existing account password hashes. Changing `SEED_CUSTOMER_A_PASSWORD` in a file therefore does not change a password already stored in the database. The seed is restricted to development and test modes.

The Compose project is named `seatlab-local`, so its volume is isolated from other Compose projects. Changing the host port does not change a volume identity. To run a second independent checkout, use a different Compose project name and a different host port; do not point new credentials at an existing data volume.

The named volume is mounted at `/var/lib/postgresql`, matching the PostgreSQL 18 image's versioned data layout. Container initialization variables apply when a new data directory is initialized; editing `.env` does not reset an existing database volume or automatically rotate the administrator password.

Inspect startup if necessary:

```sh
docker compose ps
docker compose logs --tail 50 postgres
```

Avoid pasting resolved Compose configuration or private environment contents into a public issue; they can contain the generated database credentials.

## 4. Start the applications

Keep two terminals open at the repository root.

Terminal A:

```sh
pnpm dev:api
```

Terminal B:

```sh
pnpm dev:web
```

Nest watches API source changes. Next provides development reload for the web application. Restart the relevant process after changing its environment file.

Open <http://127.0.0.1:3000> and browse to the workshop catalog. The status page is at <http://127.0.0.1:3000/status>. A direct request to <http://127.0.0.1:3001/api/health> should return:

```json
{
  "status": "ok",
  "service": "seatlab-api"
}
```

This confirms API liveness. It does not independently verify database readiness.

## 5. Sign in and reserve

Open `apps/api/.env.auth-seed` privately in your editor. Use one of these account/password pairs:

| Email                     | Local password variable    |
| ------------------------- | -------------------------- |
| `customer-a@seatlab.test` | `SEED_CUSTOMER_A_PASSWORD` |
| `customer-b@seatlab.test` | `SEED_CUSTOMER_B_PASSWORD` |

Sign in, open the seeded workshop, and reserve one seat. A successful response includes a reservation ID. Reloading the page preserves the request intent in the same tab; **Check reservation result** retrieves the original receipt without taking another seat.

The seed starts with 12 seats. Each intentional new reservation consumes capacity. Starting the application or re-running a seed is not an inventory reset.

Use `127.0.0.1` consistently for the web and API. `localhost` is a different cookie host, and the exact web origin is part of the request policy. Postman uses a separate cookie jar; follow its [configuration guide](postman/README.md) for direct API checks.

## 6. Run checks

```sh
pnpm verify
pnpm test:e2e
pnpm build
```

`verify` covers formatting, lint, type checking, tooling tests, API unit tests, and repository consistency. HTTP integration tests need the prepared database and create their own fixtures. Build checks compile both applications; a successful compilation is not the same as a successful browser workflow.

For browser checks, stop the two development servers with `Ctrl+C` so Playwright starts the built applications itself, then run:

```sh
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:browser:report
```

On supported Linux environments that need Chromium system libraries, use `pnpm exec playwright install --with-deps chromium` instead of the first command. The browser suite runs booking and lost-response recovery scenarios with desktop and mobile viewport configurations. It uses the local migration and seed configuration for isolated fixtures. Use only the development database.

Playwright reports are generated under `reports/browser` and ignored by Git. The configuration can reuse an already-running local server outside CI, which is why stopping development processes first gives a clearer build verification.

Compiled local execution still uses the generated development configuration. Setting the API's `NODE_ENV=production` requires an HTTPS `WEB_ORIGIN`; see [deployment considerations](deployment.md) before changing that boundary. See [verification](verification.md) for the environments actually tested.

## Everyday database commands

```sh
pnpm db:stop
pnpm db:up
pnpm db:shell
```

`db:stop` keeps the named volume. `db:up` starts the same database again. `db:shell` opens `psql` as the restricted runtime role; enter `\q` to leave it. If migrations changed, run `pnpm db:setup` again after updating the checkout.

For normal shutdown, stop the application terminals and use `pnpm db:stop`. Do not add `--volumes` to routine Compose shutdown: deleting the named volume destroys local reservations, sessions, and account state.

## Troubleshooting

| Symptom                                              | Check                                                                                                                               |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Docker client exists but no server is reported       | Start Docker Desktop or the Linux Docker daemon                                                                                     |
| Database port is occupied                            | Use the setup port option before initial configuration, or edit the existing Compose and connection values together                 |
| `schema "app" does not exist` during grants          | Confirm migrations ran successfully against `seatlab` before grants                                                                 |
| Permission denied for a table                        | Run the reviewed grant step after migrations; keep runtime and migration URLs separate                                              |
| Password authentication failed after editing `.env`  | Existing database credentials do not rotate through file edits; restore matching values or perform an explicit role-password change |
| A seeded login no longer accepts the file's password | Seed re-runs do not overwrite a stored password hash                                                                                |
| Login works in one hostname but not another          | Use the canonical `127.0.0.1` origin and check cookie scope                                                                         |
| A browser write is rejected                          | Compare `WEB_ORIGIN`, actual browser origin, and the server-side web configuration exactly                                          |
| `429` during repeated sign-ins                       | Let the throttle interval expire; do not remove the protection to run a check                                                       |
| PowerShell blocks an npm `.ps1` launcher             | Use the installed `.cmd` launcher, such as `npm.cmd` or `pnpm.cmd`, or follow your organization's shell policy                      |
| Hooks do not run in a Git GUI                        | Check the GUI's Node/pnpm PATH and the [Git workflow guide](git-workflow.md)                                                        |

## References

- [Node.js 26.13.0 downloads](https://nodejs.org/en/download/archive/v26.13.0)
- [pnpm installation](https://pnpm.io/installation)
- [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
- [Docker Engine installation](https://docs.docker.com/engine/install/)
- [Docker Linux post-installation](https://docs.docker.com/engine/install/linux-postinstall/)
- [PostgreSQL official image](https://hub.docker.com/_/postgres)
- [Playwright browser installation](https://playwright.dev/docs/browsers)
