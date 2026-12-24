-- Run as the managed PostgreSQL database/schema owner after creating the
-- password-bearing role aair_app in the provider console.
-- This role receives application DML only; it must not be a superuser.

GRANT CONNECT ON DATABASE aair_db TO aair_app;
GRANT USAGE ON SCHEMA public TO aair_app;
-- Scope table privileges to the application's schema objects. Grant access
-- explicitly when a future migration adds an object used by the application.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.ai_labeler_results, public.annotation_sessions,
    public.annotation_tasks, public.annotations, public.audit_logs,
    public.documents, public.manual_labeler_results, public.prompt_templates,
    public.result_analysis_actions, public.result_analysis_completions,
    public.review_cases, public.review_decisions, public.review_field_decisions,
    public.role_permissions, public.session_members, public.task_section_progress,
    public.terminology_entries, public.users, public.work_time_entries,
    public.user_permission_overrides, public.term_audit_logs,
    public.ai_extraction_jobs, public.manual_session_ai_jobs,
    public.manual_result_drafts, public.manual_result_history_outbox,
    public.auth_login_attempt_windows, public.jwt_revocations
TO aair_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO aair_app;
