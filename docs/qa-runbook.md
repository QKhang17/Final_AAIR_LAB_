# QA environment and E2E runbook

The QA stack is isolated from production: it starts its own PostgreSQL database,
Mailpit SMTP inbox, backend (`qa` Spring profile), and frontend. All credentials
come from an ignored `.env.e2e` file or the CI secret manager.

## Configure and start

1. Copy `.env.e2e.example` to `.env.e2e`.
2. Replace every `REPLACE_*` value with unique QA-only values. `QA_JWT_SECRET`
   must be at least 32 bytes. To exercise Gemini, set `GEMINI_API_KEY` and
   `E2E_RUN_AI=true` in that ignored file.
3. Start the stack:

   ```sh
   docker compose --env-file .env.e2e -f docker-compose.qa.yml up -d --build
   ```

4. Open the app at `http://localhost:5173`; Mailpit is at
   `http://localhost:8025`.

## Run E2E

Run the API harness from the repository root:

```sh
node tests/e2e/complete-system.test.mjs
```

The script logs in with the seven QA-only accounts, calls `/api/qa/cleanup`
before and after its run, and only creates documents/sessions whose names begin
with `qa_e2e_`. The cleanup route is compiled only for profile `qa`, requires an
Admin token, and is unavailable in production.

To reset the whole disposable stack, use `docker compose ... down -v`. That
removes only the QA volume created by this compose file.
