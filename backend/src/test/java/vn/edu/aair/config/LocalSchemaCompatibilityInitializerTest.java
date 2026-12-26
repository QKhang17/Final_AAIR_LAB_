package vn.edu.aair.config;

import org.junit.jupiter.api.Test;
import org.springframework.dao.PermissionDeniedDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;

import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LocalSchemaCompatibilityInitializerTest {

    @Test
    void skipsDdlWhenSchemaAlreadyContainsAllPatchedObjects() {
        var db = mock(JdbcTemplate.class);
        when(db.queryForObject(anyString(), eq(Boolean.class), anyString(), anyString())).thenReturn(true);
        when(db.queryForObject(anyString(), eq(Boolean.class), anyString())).thenReturn(true);

        new LocalSchemaCompatibilityInitializer(db).ensureCompatibleSchema();

        verify(db, never()).execute(anyString());
    }

    @Test
    void appliesMissingColumnsAndTablesIdempotently() {
        var db = mock(JdbcTemplate.class);
        when(db.queryForObject(anyString(), eq(Boolean.class), anyString(), anyString())).thenReturn(false);
        when(db.queryForObject(anyString(), eq(Boolean.class), anyString())).thenReturn(false);

        new LocalSchemaCompatibilityInitializer(db).ensureCompatibleSchema();

        verify(db).execute(contains("ADD COLUMN IF NOT EXISTS storage_key"));
        verify(db).execute(contains("ADD COLUMN IF NOT EXISTS final_source_page"));
        verify(db).execute(contains("ADD COLUMN IF NOT EXISTS must_change_password"));
        verify(db).execute(contains("ADD COLUMN IF NOT EXISTS session_version"));
        verify(db).execute(contains("CREATE TABLE IF NOT EXISTS ai_extraction_jobs"));
        verify(db).execute(contains("CREATE TABLE IF NOT EXISTS auth_login_attempt_windows"));
        verify(db).execute(contains("CREATE TABLE IF NOT EXISTS jwt_revocations"));
    }

    @Test
    void logsWarningInsteadOfFailingStartupWhenDbRoleLacksDdlPrivilege() {
        var db = mock(JdbcTemplate.class);
        when(db.queryForObject(anyString(), eq(Boolean.class), anyString(), anyString())).thenReturn(false);
        when(db.queryForObject(anyString(), eq(Boolean.class), anyString())).thenReturn(false);
        org.mockito.Mockito.doThrow(new PermissionDeniedDataAccessException("denied", new SQLException("permission denied")))
                .when(db).execute(anyString());

        assertDoesNotThrow(() -> new LocalSchemaCompatibilityInitializer(db).ensureCompatibleSchema());
    }
}
