# Git workflow and quality gates

[Documentation index](README.md) | [Local setup](setup.md)

Keep `main` releasable and use a short-lived branch for one feature or fix. A commit should explain a coherent behavior change; its tests and documentation belong in the same change when they define that behavior.

## Start from an up-to-date main

Check your working tree before switching branches:

```sh
git status --short
git fetch origin
git switch main
git merge --ff-only origin/main
git switch -c feat/booking-feedback
```

`fetch` updates your local view of the remote without changing source files. `--ff-only` advances a branch only when no divergent merge is needed. If it fails, inspect the local commits instead of forcing a reset.

Use names such as `feat/booking-feedback`, `fix/session-expiry`, or `docs/database-setup`. Avoid combining a dependency upgrade, unrelated formatting changes, and booking behavior in one branch.

## Review, stage, and commit

After editing, inspect the diff and stage the exact paths you intend to commit:

```sh
git diff
git add apps/web/src/features/reservations/reservation-result.tsx
git diff --cached
git commit -m "feat(web): clarify reservation recovery feedback"
```

Add matching tests and documentation by their paths when they changed. `git add -p` can stage selected hunks, but the resulting staged snapshot must still be coherent. The verification commands inspect the working tree, so an unstaged fix must not be the only reason a staged change passes.

To unstage a file while keeping its edits:

```sh
git restore --staged apps/web/src/features/reservations/reservation-result.tsx
```

This is different from `git restore <path>`, which can discard working-tree edits. Inspect `git diff` and preserve wanted work before using a command that replaces file contents.

### Commit message format

```text
type(scope): describe the resulting behavior
```

| Type       | Use                                             |
| ---------- | ----------------------------------------------- |
| `feat`     | Add a user-visible or API capability            |
| `fix`      | Correct an existing behavior                    |
| `refactor` | Improve structure without changing the contract |
| `test`     | Add or strengthen a test                        |
| `docs`     | Update documentation                            |
| `chore`    | Maintain tooling or dependency configuration    |
| `ci`       | Change automated delivery or verification       |

Examples:

```text
fix(api): preserve capacity when a reservation insert fails
test(auth): reject a copied cookie after sign-out
docs(database): explain runtime column grants
```

Use an imperative subject with a concrete effect. A body should explain why the change is needed when the subject cannot carry that context. Keep unrelated work in separate commits so each change can be reviewed and reverted on its own.

## Husky and commitlint

The repository already contains its hooks. `pnpm install` runs `prepare`, which calls `.husky/install.mjs`. The installer configures Husky only for a development Git checkout and skips CI or production installation. To restore the local hook installation after a Git configuration change:

```sh
pnpm prepare
git config --get core.hooksPath
```

The hook path should be `.husky/_`. The official initialization command for a new repository is `pnpm exec husky init`; there is no need to rerun it on this checkout or overwrite its existing hook files.

| Hook         | Commands                                | Purpose                                                                         |
| ------------ | --------------------------------------- | ------------------------------------------------------------------------------- |
| `pre-commit` | `pnpm check:staged`, then `pnpm verify` | Reject private configuration in the staged files and run the local quality gate |
| `commit-msg` | `pnpm exec commitlint --edit "$1"`      | Validate the message being committed                                            |
| `pre-push`   | `pnpm build`                            | Ensure both applications compile before a normal push                           |

The staged-file check recognizes private environment filenames, private-key headers, and selected token formats. It is a focused guard, not a complete secret scanner. Review every staged diff, including an example configuration file.

`verify` checks formatting, lint, types, tooling tests, API unit tests, and repository consistency. A formatting failure can be fixed with `pnpm format`; inspect and stage those formatting changes before committing again. Integration and browser checks run separately because they need a prepared database and runtime.

Hooks use POSIX shell syntax. Git for Windows provides that shell even when the interactive terminal is PowerShell. `.gitattributes` keeps text files at LF endings. Do not add PowerShell syntax or obsolete Husky bootstrap lines to the hook scripts.

If a Git GUI cannot find Node or pnpm, fix its PATH. Husky supports a user-level `~/.config/husky/init.sh` startup file for version-manager initialization. Avoid baking a machine-specific executable path into the repository.

Local hooks are feedback, not remote enforcement. CI sets `HUSKY=0` and executes explicit checks independently. It must not depend on whether the contributor used a terminal, GUI, or a client that skipped hooks.

## Keep local work before updating

Prefer a finished commit before rebasing or merging. For incomplete work, a named stash can hold tracked edits and untracked files while ignored local configuration stays in place:

```sh
git stash push --include-untracked -m "wip: booking feedback"
git fetch origin
```

After updating the intended branch, restore with `apply` so the stash remains available until you have checked the result:

```sh
git stash apply 'stash@{0}'
git status
```

Once the restored work is correct, remove that stash explicitly:

```sh
git stash drop 'stash@{0}'
```

Stash application can also conflict. Resolve the files before dropping the saved copy. A stash is local state, not a remote backup.

## Rebase an unpublished feature branch

For commits that nobody else depends on, rebasing places your feature on the updated main branch:

```sh
git switch feat/booking-feedback
git fetch origin
git rebase origin/main
```

Rebase rewrites the affected commit IDs. Use it before the first push or only under an explicitly agreed branch policy. Do not rebase public `main` or rewrite shared history merely to make the graph look tidier. For an already shared branch, merge the updated main into that branch and review the resulting change.

### Resolve a conflict in VS Code

Suppose your feature changes a reservation message while main changes the same component. When Git stops:

1. Run `git status` to identify the conflicted files and whether you are rebasing or merging.
2. Open each conflicted file in VS Code's merge editor. Read both versions and the surrounding behavior.
3. Produce the intended combined result. Choosing **Accept Both** can duplicate code; it is not automatically a correct resolution.
4. Remove conflict markers and verify imports, validation branches, and error paths.
5. Stage the resolved path and continue the operation.

For a rebase:

```sh
git add apps/web/src/features/reservations/reservation-result.tsx
git rebase --continue
```

Git may stop again for another commit. During rebase, labels such as "ours" and "theirs" refer to the rebase operation, not necessarily the branch names you expect; inspect the actual contents before selecting a side.

If the intended resolution is unclear, return to the state before the rebase:

```sh
git rebase --abort
```

For a merge conflict, stage the resolved files and finish with a meaningful conventional commit message. Use `git merge --abort` to abandon an unresolved merge. Begin these operations with a clean or safely preserved working tree so rollback is predictable.

After resolving a conflict, run `pnpm verify` and the tests for the affected behavior. Removing conflict markers only proves the text is syntactically combined.

## Open and merge a pull request

Push the feature branch after its local checks pass:

```sh
git push -u origin feat/booking-feedback
```

Create the pull request in GitHub, or use the authenticated official GitHub CLI:

```sh
gh pr create --base main --head feat/booking-feedback --web
```

Describe the problem, resulting behavior, relevant tradeoffs, and executed tests. Call out schema or permission changes explicitly. If a claim depends on an unexecuted check, say so.

For a feature containing several fixup commits, a reviewed squash merge can produce one coherent conventional commit. Preserve a purposeful multi-commit series when the repository's selected merge policy supports it. Do not rewrite previously published main history to change the presentation of a merged feature.

After the pull request is merged:

```sh
git switch main
git fetch origin
git merge --ff-only origin/main
git branch -d feat/booking-feedback
```

After a squash merge, Git may refuse `branch -d` because the original branch commits are not ancestors of main. Confirm the pull request is merged and the resulting changes are present before intentionally deleting that already-merged local branch with `git branch -D feat/booking-feedback`. A refusal is a reason to inspect, not to use force automatically.

### Local fast-forward integration

When working with an unpublished branch and no remote pull-request gate, a prepared branch can be integrated locally without creating a merge commit:

```sh
git switch main
git merge --ff-only feat/booking-feedback
```

This requires main to be an ancestor of the feature branch. It does not resolve divergence, perform a review, or bypass a protected remote's requirements.

## GitHub branch protection

After the first workflow run, configure a ruleset for `main` that requires a pull request, the CI workflow's `Quality (ubuntu-latest)`, `Quality (windows-latest)`, and `Integration` checks, and resolved review conversations. Disallow force pushes and deletion of main. Require approvals when the collaboration model has another reviewer; a solo maintainer cannot supply an independent approval of their own pull request.

Repository files do not enable these account-level rules automatically. Select the check name reported by the actual workflow run rather than guessing its UI label. The configured job must remain stable when CI is renamed or split.

CI should install from the lockfile, run repository checks and tests, prepare an isolated database, exercise HTTP and browser behavior, and build the applications. Its temporary environment must not use developer secrets or a persistent production database. See [verification](verification.md) for the current executed checks and [deployment](deployment.md) for the distinction between CI and release deployment.

## References

- [Git rebase](https://git-scm.com/docs/git-rebase)
- [Git merge](https://git-scm.com/docs/git-merge)
- [Git restore](https://git-scm.com/docs/git-restore)
- [Git stash](https://git-scm.com/docs/git-stash)
- [Husky setup](https://typicode.github.io/husky/get-started.html)
- [Husky configuration and GUI environments](https://typicode.github.io/husky/how-to.html)
- [GitHub CLI pull requests](https://cli.github.com/manual/gh_pr_create)
- [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
