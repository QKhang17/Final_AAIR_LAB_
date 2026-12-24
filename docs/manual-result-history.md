# Manual result drafts

The Manual Labeler interface saves edits after 500 ms of inactivity. The backend stores the latest draft in `manual_result_drafts` and records each accepted revision in `audit_logs` as `SAVE_MANUAL_DRAFT`. Reopening an editable task restores its draft. Saving the final labels clears the draft.

Each accepted revision is queued in the same database transaction for export to `backend/history/manual-task-<taskId>-<auditId>.json`. The exporter retries failed writes every 5 seconds. Only manual result drafts are exported. The browser keeps unacknowledged edits in local storage for recovery on the same browser, and asks before restoring a conflicting local draft. Browser storage may be unavailable or cleared, and an edit can be lost if both local storage and the server are unavailable.

The default development profile applies `backend/src/main/resources/db/manual-result-history.sql` at startup. Apply this SQL to PostgreSQL before starting other profiles. The application account needs SELECT, INSERT, UPDATE and DELETE on `manual_result_drafts` and `manual_result_history_outbox`, plus write access to the private history directory. The migration removes the earlier generic audit export trigger if installed. Existing files are retained.

Use `MANUAL_RESULT_HISTORY_DIRECTORY` for an absolute directory override and `MANUAL_RESULT_HISTORY_DELAY_MS` for the export interval. Keep the directory private and shared by all backend instances using the same outbox.
