package vn.edu.aair.workflow;

import vn.edu.aair.accounts.AccountMailService;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import vn.edu.aair.workflow.WorkspaceRequests.ReviewFieldDecision;
import vn.edu.aair.exception.AuthException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class WorkspaceServiceReviewSaveTest {
    @Mock JdbcTemplate db;
    @Mock PasswordEncoder passwords;
    @Mock AccountMailService accountMail;
    private WorkspaceService service;
    private String role;
    private boolean member;
    private long labelerCount;
    private long sourceMemberCount;
    private int caseInserts;
    private boolean concurrentCase;
    private Map<String,Object> session;
    private List<Map<String,Object>> tasks;
    private Map<String,Object> review;
    private final Map<String,Map<String,Object>> decisions = new LinkedHashMap<>();
    private final List<String> mutations = new ArrayList<>();

    @BeforeEach
    void setUp() {
        service = new WorkspaceService(db,passwords,accountMail);
        role = "REVIEWER"; member = true; labelerCount = 2; sourceMemberCount = 2;
        caseInserts = 0; concurrentCase = false; review = null; decisions.clear(); mutations.clear();
        session = new HashMap<>(Map.of("id",21L,"created_by",10L,"creator_role","MANAGER",
                "session_type","MANUAL","due_at",LocalDateTime.of(2026,12,20,17,0)));
        tasks = new ArrayList<>(List.of(task(1,31),task(2,32)));
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("reviewer","unused"));
        lenient().when(db.queryForList(anyString(),any(Object[].class))).thenAnswer(call ->
                query(call.getArgument(0),Arrays.copyOfRange(call.getArguments(),1,call.getArguments().length)));
        lenient().when(db.queryForObject(anyString(),eq(Long.class),any(Object[].class))).thenAnswer(call ->
                count(call.getArgument(0),Arrays.copyOfRange(call.getArguments(),2,call.getArguments().length)));
        lenient().when(db.update(anyString(),any(Object[].class))).thenAnswer(call -> {
            String sql = call.getArgument(0); mutations.add(sql);
            if(sql.startsWith("UPDATE review_cases SET status='IN_PROGRESS'")) review.put("status","IN_PROGRESS");
            return 1;
        });
    }

    @AfterEach void clearSecurity() { SecurityContextHolder.clearContext(); }

    private Map<String,Object> task(long id,long assignee) {
        return new HashMap<>(Map.of("id",id,"session_id",21L,"document_id",11L,"task_type","MANUAL",
                "status","SUBMITTED","assigned_to",assignee,"assigned_by",10L,"assignee_role","MANUAL_LABELER",
                "document_title","Report.pdf","assignee","labeler"+assignee));
    }

    private Map<String,Object> review(long left,long right,long assignee,String status) {
        return new HashMap<>(Map.of("id",71L,"left_task_id",left,"right_task_id",right,"document_id",11L,
                "assigned_to",assignee,"created_by",10L,"status",status,"due_at",session.get("due_at"),"document_title","Report.pdf"));
    }

    private List<Map<String,Object>> annotations(long taskId) {
        return List.of(Map.of("id",taskId*10,"label_name","report_period","label_value",taskId==1?"QII":"H1","source_page",taskId==1?3:9),
                Map.of("id",taskId*10+1,"label_name","report_year","label_value",taskId==1?"2022 year":"2021 year","source_page",1));
    }

    private List<Map<String,Object>> query(String rawSql,Object[] args) {
        String sql = rawSql.replaceAll("\\s+"," ").trim();
        if(sql.startsWith("SELECT id, username, role FROM users"))
            return List.of(Map.of("id",40L,"username","reviewer","role",role));
        if(sql.startsWith("SELECT session_id,document_id,task_type FROM annotation_tasks"))
            return tasks.stream().filter(t->t.get("id").equals(args[0])).map(HashMap::new).map(t->(Map<String,Object>)t).toList();
        if(sql.startsWith("SELECT s.*,creator.role AS creator_role")) return List.of(new HashMap<>(session));
        if(sql.startsWith("SELECT t.*,u.role AS assignee_role"))
            return tasks.stream().filter(t->t.get("session_id").equals(args[0]) && t.get("document_id").equals(args[1]) && "MANUAL".equals(t.get("task_type"))).toList();
        if(sql.startsWith("SELECT id,left_task_id,right_task_id FROM review_cases")) {
            if(review==null) return List.of();
            boolean pair = (review.get("left_task_id").equals(args[0]) && review.get("right_task_id").equals(args[1]))
                    || (review.get("left_task_id").equals(args[2]) && review.get("right_task_id").equals(args[3]));
            return pair?List.of(new HashMap<>(review)):List.of();
        }
        if(sql.startsWith("INSERT INTO review_cases")) {
            assertTrue(sql.contains("ON CONFLICT DO NOTHING"));
            assertEquals(List.of(11L,1L,2L,40L,10L,session.get("due_at")),Arrays.asList(args));
            caseInserts++; mutations.add(sql);
            review = review(concurrentCase?2:1,concurrentCase?1:2,40,"PENDING");
            return concurrentCase?List.of():List.of(new HashMap<>(review));
        }
        if(sql.startsWith("SELECT rc.*,d.title AS document_title"))
            return review!=null && review.get("id").equals(args[0])?List.of(new HashMap<>(review)):List.of();
        if(sql.startsWith("SELECT n.id,n.label_name")) return annotations(((Number)args[0]).longValue());
        if(sql.startsWith("INSERT INTO review_field_decisions")) {
            assertEquals(71L,args[0]);
            assertEquals((long) args.length, sql.chars().filter(ch -> ch == '?').count());
            mutations.add(sql);
            var row = new HashMap<String,Object>();
            row.put("id",100L+decisions.size()); row.put("review_case_id",args[0]); row.put("field_key",args[1]);
            row.put("field_name",args[2]); row.put("final_value",args[10]); row.put("final_source_page",args[11]);
            row.put("selected_source",args[12]); row.put("reviewed_by",args[14]);
            decisions.put((String)args[1],row);
            return List.of(new HashMap<>(row));
        }
        if(sql.startsWith("SELECT * FROM review_field_decisions") || sql.startsWith("SELECT fd.*"))
            return decisions.values().stream().map(HashMap::new).map(t->(Map<String,Object>)t).toList();
        if(sql.startsWith("SELECT t.*,d.title AS document_title")) {
            boolean requested = sql.contains("WHERE t.id=?");
            long taskId = ((Number)args[requested?0:2]).longValue();
            for(var task:tasks) if((((Number)task.get("id")).longValue()==taskId)==requested)
                return List.of(new HashMap<>(task));
            return List.of();
        }
        throw new AssertionError("Unexpected query: "+sql);
    }

    private Long count(String sql,Object[] args) {
        if(sql.contains("FROM annotation_tasks t WHERE t.id=?")) return member?1L:0L;
        if(sql.contains("JOIN users u") && sql.contains("MANUAL_LABELER")) return labelerCount;
        if(sql.contains("user_id IN (?,?)")) return sourceMemberCount;
        if(sql.contains("FROM session_members WHERE session_id=? AND user_id=?")) {
            assertEquals(21L,args[0]); assertEquals(40L,args[1]); return member?1L:0L;
        }
        throw new AssertionError("Unexpected count: "+sql);
    }

    private Map<String,Object> save(long caseId,String key,String source,String value) {
        return service.saveReviewField(caseId,key,new ReviewFieldDecision(source,value,null,null));
    }

    private void rejects(HttpStatus status,Runnable action) {
        assertEquals(status,assertThrows(AuthException.class,action::run).getStatus());
        assertTrue(decisions.isEmpty());
    }

    @Test void savesVirtualComparisonUsingItsAssignedReviewerManagerAndDeadline() {
        var saved = save(-1,"report_period","LEFT"," QII ");
        assertEquals(71L,saved.get("review_case_id")); assertEquals("QII",saved.get("final_value"));
        assertEquals("LEFT",saved.get("selected_source")); assertEquals(40L,saved.get("reviewed_by"));
        assertEquals(10L,review.get("created_by")); assertEquals(40L,review.get("assigned_to"));
        assertEquals(session.get("due_at"),review.get("due_at")); assertEquals(1,caseInserts);
    }

    @Test void retriesReuseOneCaseAndReloadReturnsBothPersistedFields() {
        save(-1,"report_period","LEFT","QII");
        save(-1,"report_year","CUSTOM","2022 year");
        save(-1,"report_year","CUSTOM","2022 year");
        var reloaded = service.reviewCase(-1);
        assertEquals(71L,reloaded.get("id")); assertEquals(1,caseInserts); assertEquals(2,decisions.size());
        @SuppressWarnings("unchecked") var fields = (List<Map<String,Object>>)reloaded.get("fields");
        assertEquals(List.of("QII","2022 year"),fields.stream().map(f->f.get("finalValue")).toList());
    }

    @Test void openingVirtualComparisonDoesNotCreateOrWriteAnything() {
        assertEquals(-1L,service.reviewCase(-1).get("id"));
        assertEquals(0,caseInserts); assertTrue(mutations.isEmpty());
    }

    @ParameterizedTest @CsvSource({"LEFT,RIGHT","RIGHT,LEFT","CUSTOM,CUSTOM"})
    void existingReversedPairKeepsTheChosenSource(String source,String expected) {
        review = review(2,1,40,"PENDING");
        assertEquals(expected,save(-1,"report_period",source,"QII").get("selected_source"));
        assertEquals(0,caseInserts);
    }

    @Test void positiveCaseSaveKeepsTheExistingContract() {
        review = review(1,2,40,"PENDING");
        var saved = service.saveReviewField(71, "report_year", new ReviewFieldDecision("CUSTOM", "2021 year", 3, null));
        assertEquals("CUSTOM", saved.get("selected_source"));
        assertEquals(3, saved.get("final_source_page"));
        assertEquals(0,caseInserts);
    }

    @Test void concurrentManagerCaseIsReusedWithCorrectSourceOrientation() {
        concurrentCase = true;
        assertEquals("RIGHT",save(-1,"report_period","LEFT","QII").get("selected_source"));
        assertEquals(1,caseInserts); assertEquals(71L,review.get("id"));
    }

    @Test void rejectsReviewerOutsideSessionBeforeCreatingCase() {
        member = false; rejects(HttpStatus.FORBIDDEN,()->save(-1,"report_year","LEFT","2022 year"));
        assertEquals(0,caseInserts);
    }

    @ParameterizedTest @ValueSource(strings={"MANAGER","MANUAL_LABELER","AI_LABELER","ADMIN"})
    void rejectsOtherRoles(String otherRole) {
        role = otherRole; rejects(HttpStatus.FORBIDDEN,()->save(-1,"report_year","LEFT","2022 year"));
        assertEquals(0,caseInserts);
    }

    @Test void rejectsUnauthenticatedSave() {
        SecurityContextHolder.clearContext();
        rejects(HttpStatus.UNAUTHORIZED,()->save(-1,"report_year","LEFT","2022 year"));
        assertEquals(0,caseInserts);
    }

    @Test void rejectsUnsubmittedSource() {
        tasks.get(1).put("status","IN_PROGRESS");
        rejects(HttpStatus.CONFLICT,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @Test void rejectsPairFromDifferentSessions() {
        tasks.get(1).put("session_id",22L);
        rejects(HttpStatus.CONFLICT,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @Test void rejectsTwoTasksFromOneLabeler() {
        tasks.get(1).put("assigned_to",31L);
        rejects(HttpStatus.BAD_REQUEST,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @Test void rejectsTasksAssignedByAnotherManager() {
        tasks.get(1).put("assigned_by",20L);
        rejects(HttpStatus.BAD_REQUEST,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @Test void rejectsLabelerWhoIsNoLongerInTheSession() {
        sourceMemberCount = 1;
        rejects(HttpStatus.BAD_REQUEST,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @Test void rejectsExistingCaseAssignedToAnotherReviewer() {
        review = review(1,2,99,"PENDING");
        rejects(HttpStatus.FORBIDDEN,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @Test void completedCaseCannotBeReopenedOrDuplicatedFromAVirtualId() {
        review = review(1,2,40,"COMPLETED");
        rejects(HttpStatus.CONFLICT,()->save(-1,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }

    @ParameterizedTest @ValueSource(longs={0,Long.MIN_VALUE})
    void rejectsInvalidCaseIds(long id) {
        rejects(HttpStatus.BAD_REQUEST,()->save(id,"report_year","LEFT","2022 year")); assertEquals(0,caseInserts);
    }
}
