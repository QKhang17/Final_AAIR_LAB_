package vn.edu.aair.workflow;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import vn.edu.aair.accounts.AccountMailService;
import vn.edu.aair.exception.AuthException;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WorkspaceServiceAnalysisCompletionTest {
    private final JdbcTemplate db = mock(JdbcTemplate.class);
    private final WorkspaceService service =
            new WorkspaceService(db, mock(PasswordEncoder.class), mock(AccountMailService.class));
    private String taskStatus;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("analyst01", "token"));
        when(db.queryForList(anyString(), any(Object[].class))).thenAnswer(call -> {
            String sql = call.getArgument(0);
            if (sql.startsWith("SELECT id, username, role FROM users"))
                return List.of(Map.of("id", 9L, "username", "analyst01", "role", "RESULT_ANALYST"));
            if (sql.startsWith("SELECT t.id,d.title")) return List.of(Map.of("id", 40L, "document_title", "Report"));
            if (sql.startsWith("SELECT run_id")) return List.of(Map.of("run_id", "a"), Map.of("run_id", "b"));
            if (sql.startsWith("SELECT indicator_name"))
                return List.of(Map.of("indicator_name", "REVENUE", "indicator_value", "100"));
            if (sql.startsWith("SELECT status FROM annotation_tasks")) return List.of(Map.of("status", taskStatus));
            return List.of();
        });
    }

    @AfterEach
    void tearDown() { SecurityContextHolder.clearContext(); }

    @Test
    void completingAnalysisApprovesSubmittedAiTask() {
        taskStatus = "SUBMITTED";

        assertEquals(List.of(40L), service.completeAnalysis(3L).get("completedTaskIds"));

        verify(db).update(contains("SET status='APPROVED'"), eq(40L));
        verify(db).update(contains("INSERT INTO result_analysis_completions"), eq(40L), eq(9L));
    }

    @Test
    void completingAnalysisRejectsTaskTheLabelerHasNotSubmitted() {
        taskStatus = "IN_PROGRESS";

        assertEquals(HttpStatus.CONFLICT,
                assertThrows(AuthException.class, () -> service.completeAnalysis(3L)).getStatus());

        verify(db, never()).update(contains("SET status='APPROVED'"), any(Object[].class));
        verify(db, never()).update(contains("INSERT INTO result_analysis_completions"), any(Object[].class));
    }
}
