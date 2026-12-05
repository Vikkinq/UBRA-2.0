These rules override any other guideline in this file, including Laravel Boost's instructions to run artisan, tinker, tests, composer or npm commands.

# UBRA 2.0 agent guardrails

Laravel API (`/backend`) and Next.js (`/frontend`). All AI agents working in this repo must follow these rules.

## Ask first — clear yes required

Never run without asking and getting approval:

- Any `php artisan` command (migrate, db:seed, migrate:fresh, tinker, cache/config clear, make:*, queue, schedule).
- Any `composer` or `npm`/`npx`/`pnpm` command (install, update, require, run dev, build, lint, test).
- Tests of any kind (phpunit, pest, vitest, playwright).
- Any git command that changes state (add, commit, push, pull, merge, rebase, reset, checkout, stash, branch delete).
- Starting, stopping, or restarting servers or watchers.

## Never do (unless explicitly asked)

- Create, edit, or delete test files (`tests/`, `*.test.ts`, `*.spec.ts`, Pest or PHPUnit classes) unless tests are requested.
- Edit or read `.env` or secrets; ask for values instead.
- Read `storage/logs/laravel.log` or other logs unless pasted by the user.
- Add, remove, or upgrade packages in `composer.json` or `package.json` without asking.
- Delete or rename files outside the current task scope without asking.
- Create migrations or seeders unless the task explicitly asks.

## How to work

- Change only what the task asks; no unrelated refactors or "while I'm here" edits.
- If a step needs a command, state the exact command and why; wait for the user to run it or approve.
- When unclear, ask instead of guessing.
- Prefer simple, readable code; follow existing codebase patterns.
- At the end, list changed files and any command I need to run myself.