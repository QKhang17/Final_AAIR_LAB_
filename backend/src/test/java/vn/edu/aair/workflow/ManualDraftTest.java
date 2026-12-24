package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import vn.edu.aair.accounts.AccountMailService;
import vn.edu.aair.exception.AuthException;
import vn.edu.aair.workflow.WorkspaceRequests.DraftLabel;
import vn.edu.aair.workflow.WorkspaceRequests.ManualDraft;
import vn.edu.aair.workflow.WorkspaceRequests.Label;
import vn.edu.aair.workflow.WorkspaceRequests.Labels;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ManualDraftTest {
    private final JdbcTemplate db=mock(JdbcTemplate.class);
    private WorkspaceService service;
    private long assignee=7, revision=0;
    private String taskStatus="IN_PROGRESS";

    @BeforeEach void setup() {
        service=new WorkspaceService(db,mock(org.springframework.security.crypto.password.PasswordEncoder.class),mock(AccountMailService.class));
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("manual","unused"));
        when(db.queryForList(anyString(),any(Object[].class))).thenAnswer(call->{
            String sql=call.getArgument(0);
            if(sql.startsWith("SELECT id, username, role FROM users")) return List.of(Map.of("id",7L,"username","manual","role","MANUAL_LABELER"));
            if(sql.startsWith("SELECT * FROM annotation_tasks")) return List.of(Map.of("assigned_to",assignee,"task_type","MANUAL","status",taskStatus));
            if(sql.startsWith("SELECT revision FROM manual_result_drafts")) return revision==0?List.of():List.of(Map.of("revision",revision));
            if(sql.startsWith("INSERT INTO audit_logs")) return List.of(Map.of("id",15L,"created_at","2026-12-17 10:00:00"));
            return List.of();
        });
    }
    @AfterEach void cleanup(){SecurityContextHolder.clearContext();}

    private ManualDraft draft(long version) {
        return new ManualDraft(version,List.of(new DraftLabel("Revenue","42",1,null,null,null)));
    }

    @Test void savesRevisionAndQueuesItsSnapshot() throws Exception {
        assertEquals(15L,service.saveManualDraft(3,draft(0)).get("revision"));
        var payload=org.mockito.ArgumentCaptor.forClass(String.class);
        verify(db).update(eq("INSERT INTO manual_result_history_outbox(audit_id,task_id,payload) VALUES (?,?,CAST(? AS jsonb))"),eq(15L),eq(3L),payload.capture());
        var snapshot=new ObjectMapper().readTree(payload.getValue());
        assertEquals("42",snapshot.path("labels").get(0).path("labelValue").asText());
        assertEquals(15,snapshot.path("auditId").asLong());
    }

    @Test void rejectsStaleOrUnassignedEdits() {
        revision=12;
        assertEquals(HttpStatus.CONFLICT,assertThrows(AuthException.class,()->service.saveManualDraft(3,draft(0))).getStatus());
        assignee=8;
        assertEquals(HttpStatus.FORBIDDEN,assertThrows(AuthException.class,()->service.saveManualDraft(3,draft(12))).getStatus());
        verify(db,never()).update(anyString(),any(Object[].class));
    }

    @Test void savingPendingDraftStartsTaskWithoutChangingRejectedTasks() {
        taskStatus="PENDING";
        service.saveManualDraft(3,draft(0));
        verify(db).update("UPDATE annotation_tasks SET status='IN_PROGRESS' WHERE id=? AND status='PENDING'",3L);
        taskStatus="REJECTED";
        service.saveManualDraft(3,draft(0));
        verify(db,times(2)).update("UPDATE annotation_tasks SET status='IN_PROGRESS' WHERE id=? AND status='PENDING'",3L);
    }

    @Test void emptyDraftDoesNotStartPendingTask() {
        taskStatus="PENDING";
        service.saveManualDraft(3,new ManualDraft(0L,List.of(new DraftLabel("Revenue","",null,null,null,null))));
        verify(db,never()).update("UPDATE annotation_tasks SET status='IN_PROGRESS' WHERE id=? AND status='PENDING'",3L);
    }

    @Test void savesSourceTextAndConfirmationWithTheRegion() {
        var box=Map.<String,Object>of("x",0.1,"y",0.2,"w",0.3,"h",0.04,"sourceUnit","MILLION");
        service.labels(3,new Labels(List.of(new Label("revenue","1200000",4,null,box,"1,2",true))));
        verify(db).update(startsWith("INSERT INTO annotations"),eq(3L),eq("revenue"),eq("1200000"),eq(4),isNull(),anyString(),eq("1,2"),eq(true),eq(7L));
    }
}
