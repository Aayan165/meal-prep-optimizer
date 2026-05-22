## How to run

1. Install Node.js 18+ and npm.
2. From the project root run:

```bash
npm install
npm run dev
```

The dev command starts both backend and frontend; the frontend is available at http://localhost:5173 and the backend health endpoint is at http://localhost:3001/api/health. See the run command in the README: [README.md](README.md#L45).

## Stack choice

- Frontend: React + Vite — fast dev feedback and small build output.
- Backend: Node.js + Express — lightweight, matches frontend language (JS) and keeps the submission compact.
- Storage: SQLite — file-backed persistence that works on a fresh machine without extra services.

Why this stack: minimal friction to run on a fresh machine and easy to implement full-stack features quickly. A worse choice would be a heavy hosted DB or a large framework (e.g., a full monolithic Java stack) because it increases setup steps and makes evaluation on a fresh machine harder.

## One real edge case (handled)

Edge case: expiry date validation and expired labeling.

- The server validates that the expiry date uses `YYYY-MM-DD` and is a valid date (see the `parseDate` usage). See validation code at [backend/src/utils/validation.js](backend/src/utils/validation.js#L68).
- Additionally, the server enforces that a pantry item's expiry date must be today or later when creating/updating items; attempts to set a past date are rejected. See the enforcement at [backend/src/utils/validation.js](backend/src/utils/validation.js#L127).
- Items whose expiry date has been reached or passed are labeled `expired` and include a `daysUntil` field when listing or fetching alerts. See the pantry listing at [backend/src/controllers/pantryController.js](backend/src/controllers/pantryController.js#L22) and the alerts output at [backend/src/controllers/alertsController.js](backend/src/controllers/alertsController.js#L15).

Without these checks, users could add past expiry dates, and the app's alerts and recommendation logic could silently ignore or mis-handle expired items.

## AI usage

This submission does not call any external AI services at runtime. There is no API key required or included. (If you previously saw experimental AI integration during development, it was removed / not present in the current repository state.)

If you used AI in development, list tools/prompts/changes here. Currently: none.

## Honest gap

One thing that's not good enough: automated tests and CI are absent. With another day I'd add a small test suite (unit tests for validation, and an integration test that exercises the suggest endpoint), plus a simple GitHub Actions workflow to run tests on each push.
