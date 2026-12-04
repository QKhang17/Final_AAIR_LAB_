#!/bin/sh
# Runs only from docker-compose.qa.yml after an empty QA schema is initialized.
# Values are supplied by the ignored .env.e2e file or CI secret store.
set -eu

require_value() {
  value=$(printenv "$1" 2>/dev/null || true)
  if [ -z "$value" ]; then
    echo "Missing required QA seed variable: $1" >&2
    exit 1
  fi
}

for variable in \
  E2E_ADMIN_USERNAME E2E_ADMIN_PASSWORD \
  E2E_MANAGER_USERNAME E2E_MANAGER_PASSWORD \
  E2E_MANUAL_1_USERNAME E2E_MANUAL_1_PASSWORD \
  E2E_MANUAL_2_USERNAME E2E_MANUAL_2_PASSWORD \
  E2E_AI_LABELER_USERNAME E2E_AI_LABELER_PASSWORD \
  E2E_REVIEWER_USERNAME E2E_REVIEWER_PASSWORD \
  E2E_ANALYST_USERNAME E2E_ANALYST_PASSWORD; do
  require_value "$variable"
done

for username in \
  "$E2E_ADMIN_USERNAME" "$E2E_MANAGER_USERNAME" \
  "$E2E_MANUAL_1_USERNAME" "$E2E_MANUAL_2_USERNAME" \
  "$E2E_AI_LABELER_USERNAME" "$E2E_REVIEWER_USERNAME" "$E2E_ANALYST_USERNAME"; do
  case "$username" in
    qa_*) ;;
    *) echo "QA usernames must begin with qa_: $username" >&2; exit 1 ;;
  esac
done

psql --set=ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v admin_username="$E2E_ADMIN_USERNAME" -v admin_password="$E2E_ADMIN_PASSWORD" \
  -v manager_username="$E2E_MANAGER_USERNAME" -v manager_password="$E2E_MANAGER_PASSWORD" \
  -v manual_1_username="$E2E_MANUAL_1_USERNAME" -v manual_1_password="$E2E_MANUAL_1_PASSWORD" \
  -v manual_2_username="$E2E_MANUAL_2_USERNAME" -v manual_2_password="$E2E_MANUAL_2_PASSWORD" \
  -v ai_labeler_username="$E2E_AI_LABELER_USERNAME" -v ai_labeler_password="$E2E_AI_LABELER_PASSWORD" \
  -v reviewer_username="$E2E_REVIEWER_USERNAME" -v reviewer_password="$E2E_REVIEWER_PASSWORD" \
  -v analyst_username="$E2E_ANALYST_USERNAME" -v analyst_password="$E2E_ANALYST_PASSWORD" <<'SQL'
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (username, email, password, role, is_active, status, created_by)
VALUES
  (:'admin_username', lower(:'admin_username') || '@qa.aair.test', crypt(:'admin_password', gen_salt('bf', 10)), 'ADMIN', TRUE, 'AVAILABLE', 'qa_seed'),
  (:'manager_username', lower(:'manager_username') || '@qa.aair.test', crypt(:'manager_password', gen_salt('bf', 10)), 'MANAGER', TRUE, 'AVAILABLE', 'qa_seed'),
  (:'manual_1_username', lower(:'manual_1_username') || '@qa.aair.test', crypt(:'manual_1_password', gen_salt('bf', 10)), 'MANUAL_LABELER', TRUE, 'AVAILABLE', 'qa_seed'),
  (:'manual_2_username', lower(:'manual_2_username') || '@qa.aair.test', crypt(:'manual_2_password', gen_salt('bf', 10)), 'MANUAL_LABELER', TRUE, 'AVAILABLE', 'qa_seed'),
  (:'ai_labeler_username', lower(:'ai_labeler_username') || '@qa.aair.test', crypt(:'ai_labeler_password', gen_salt('bf', 10)), 'AI_LABELER', TRUE, 'AVAILABLE', 'qa_seed'),
  (:'reviewer_username', lower(:'reviewer_username') || '@qa.aair.test', crypt(:'reviewer_password', gen_salt('bf', 10)), 'REVIEWER', TRUE, 'AVAILABLE', 'qa_seed'),
  (:'analyst_username', lower(:'analyst_username') || '@qa.aair.test', crypt(:'analyst_password', gen_salt('bf', 10)), 'RESULT_ANALYST', TRUE, 'AVAILABLE', 'qa_seed')
ON CONFLICT (username) DO UPDATE
SET email = EXCLUDED.email,
    password = EXCLUDED.password,
    role = EXCLUDED.role,
    is_active = TRUE,
    status = 'AVAILABLE',
    created_by = 'qa_seed';
SQL
