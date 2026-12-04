-- Add TERMINOLOGY to account creation and the default permission matrix.
-- Run once in pgAdmin while connected to database aair_db.
-- This migration does not create a user or a password.

BEGIN;

ALTER TABLE users DROP CONSTRAINT IF EXISTS ck_users_role;
ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (
    role IN (
        'USER',
        'ADMIN',
        'MANAGER',
        'AI_LABELER',
        'MANUAL_LABELER',
        'REVIEWER',
        'RESULT_ANALYST',
        'TERMINOLOGY'
    )
);

ALTER TABLE role_permissions DROP CONSTRAINT IF EXISTS ck_role_permissions_role;
ALTER TABLE role_permissions ADD CONSTRAINT ck_role_permissions_role CHECK (
    role IN ('ADMIN', 'MANAGER', 'TERMINOLOGY')
);

WITH feature_list(feature) AS (
    VALUES
        ('DASHBOARD'),
        ('USER_MANAGEMENT'),
        ('PERMISSION_MANAGEMENT'),
        ('AUDIT_LOGS'),
        ('DOCUMENTS'),
        ('SESSIONS'),
        ('TASKS'),
        ('STATISTICS')
),
action_list(action) AS (
    VALUES ('READ'), ('WRITE'), ('EXECUTE'), ('DELETE')
)
INSERT INTO role_permissions (role, feature, action, enabled)
SELECT 'TERMINOLOGY', f.feature, a.action,
       f.feature = 'DASHBOARD' AND a.action = 'READ'
FROM feature_list f
CROSS JOIN action_list a
ON CONFLICT (role, feature, action) DO NOTHING;

COMMIT;

SELECT role, feature, action, enabled
FROM role_permissions
WHERE role = 'TERMINOLOGY'
ORDER BY feature, action;
