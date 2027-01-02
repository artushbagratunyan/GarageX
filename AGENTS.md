# GarageX contributor instructions

These instructions apply throughout `artushbagratunyan/GarageX`. Start with the user's current request, [project status](PROJECT_STATUS.md), [next tasks](NEXT_TASKS.md) and [design guidance](DESIGN.md). Use [README.md](README.md) for setup and verification when the task permits them.

## Start on the right branch

Run these checks from the repository root before editing.

```sh
git status --short --branch
git branch -avv
git rev-parse HEAD
git log --oneline --decorate --graph --all -15
```

- `dev` is the integration base. `main` is stable. Work on an isolated feature branch. For Wave 5.6 use `feature/wave5-6-model-quality`. Never edit `dev` or `main` directly.
- Verify the remote branch and commit when connected. Remote-tracking refs can be stale. Follow the [cross-device procedure](PROJECT_STATUS.md#resume-on-another-computer) before creating a branch with the same name. Preserve existing work, including untracked files. Investigate divergence before switching or reconciling.
- Obtain explicit user approval before committing, pushing or merging. Permission for one action does not authorize the others.
- Treat the backlog as proposals. The recovery task covers documentation only. Until the user extends that scope, leave application code, assets and databases untouched. Do not start Wave 6. Interior View is postponed.

## Check side effects before running commands

- Under `frontend/` also follow [frontend/AGENTS.md](frontend/AGENTS.md). Before writing frontend code, read the relevant installed guides in `frontend/node_modules/next/dist/docs/` and heed deprecation notices.
- `npm run dev` and `npm run build` in `frontend/` run preview synchronization first. It can rewrite manifests, stills and thumbnails. With frontend dependencies installed, `npm --prefix frontend run previews -- --check` checks freshness without writing assets.
- Compose startup runs migrations, imports the catalog and purges expired drafts. Django and browser suites use PostgreSQL. Skip these during database-free tasks. When authorized, use isolated test data and run the two suites separately.
- Keep credentials, local configuration, database files, private uploads, personal plates and review captures out of Git, shared previews and handoff notes. Use synthetic test data. Follow [security guidance](docs/SECURITY.md).

## Protect the vehicle studio

- Follow [DESIGN.md](DESIGN.md) for framing, stationary orbit, mode switches and accessibility. Preserve Armenian front and rear plates, 2D placement, paint finishes, saved paint compatibility and M4 graphics. Keep personal frozen frames in memory and public renders free of personalized plates.
- Match the exact variant, body and generation. Keep prototype and unfinished labels until reviewed. Tests establish technical behavior. Visual acceptance requires separate review.
- Use only free assets with documented provenance and terms compatible with modification, commercial use and redistribution. Preserve credits and change notices for models and derived images. See [asset onboarding](docs/vehicle-assets.md) and [visual QA](docs/vehicle-visual-qa.md).

## Finish every task

**After each completed task, update both [PROJECT_STATUS.md](PROJECT_STATUS.md) and [NEXT_TASKS.md](NEXT_TASKS.md) before handing off.** Record the date, branch, verified revision, changes, checks run or skipped and remaining risks. Close completed items and leave a concrete next action with dependencies. Update affected technical documentation and credits when applicable.

Separate repository evidence, historical test reports and user-reported work on other machines. Confirm the final diff and untracked files. State what remains local and what another checkout can actually retrieve. Never mark a task as published or merged without verifying the remote.
