# Repository tooling

`pnpm setup:local` runs `setup-local.mjs`. It creates five private environment files with independent cryptographic random secrets, matching database URLs, and a canonical loopback web origin. It preserves a complete existing configuration, rejects a partial one, and serializes concurrent setup attempts with an exclusive file lock.

The helper uses Node APIs so PowerShell, bash, and zsh users run the same project command. It creates configuration, not database users; the subsequent `pnpm db:setup` performs the explicit database steps. POSIX file modes are restrictive, but Windows file access remains governed by the directory's ACLs.

`check-staged.mjs` reads staged Git blobs and rejects private environment filenames, private-key headers, and selected access-token formats. `check-repository.mjs` checks tracked text for unresolved merge markers, LF line endings, private configuration, and broken local Markdown links. These are focused repository checks; they do not replace review or a full secret-scanning service.

`local-config.test.mjs` exercises matching credentials, safe repeated setup, partial-configuration refusal, setup failure cleanup, and concurrent setup exclusion. Run it with `pnpm test:tooling`.

The Git hooks are documented in [the Git workflow](../docs/git-workflow.md). Generated credentials and reports never belong in a commit.
