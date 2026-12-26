package vn.edu.aair.workflow;

import jakarta.validation.Valid;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.aair.dto.ApiResponse;
import vn.edu.aair.workflow.WorkspaceRequests.*;
import vn.edu.aair.documents.DocumentStorage;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api")
public class WorkspaceController {
    private static final Logger LOG=LoggerFactory.getLogger(WorkspaceController.class);
    private final WorkspaceService service;
    private final DocumentStorage storage;
    private final AiExtractionService aiExtraction;
    public WorkspaceController(WorkspaceService service,DocumentStorage storage,AiExtractionService aiExtraction) {
        this.service=service;this.storage=storage;this.aiExtraction=aiExtraction;
    }
    private ApiResponse<?> ok(Object data) { return ApiResponse.success("Success",data); }
    @GetMapping("/dashboard") public ApiResponse<?> dashboard() { return ok(service.dashboard()); }
    @GetMapping("/profile") public ApiResponse<?> profile() { return ok(service.profile()); }
    @GetMapping("/users") public ApiResponse<?> users() { return ok(service.users()); }
    @GetMapping("/roles") public ApiResponse<?> roles() { return ok(service.permissionRoles()); }
    @GetMapping("/account-roles") public ApiResponse<?> accountRoles() { return ok(service.accountManagementRoles()); }
    @GetMapping("/permissions") public ApiResponse<?> permissions(@RequestParam String role) { return ok(service.permissions(role)); }
    @PutMapping("/permissions/{role}") public ApiResponse<?> updatePermissions(@PathVariable String role,@Valid @RequestBody UpdatePermissions r) { return ok(service.updatePermissions(role,r)); }
    @GetMapping("/permissions/users/{id}") public ApiResponse<?> userPermissions(@PathVariable long id) { return ok(service.userPermissions(id)); }
    @PutMapping("/permissions/users/{id}") public ApiResponse<?> updateUserPermissions(@PathVariable long id,@Valid @RequestBody UpdateUserPermissions r) { return ok(service.updateUserPermissions(id,r)); }
    @PostMapping("/users") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> createUser(@Valid @RequestBody CreateUser r) { return ok(service.createUser(r)); }
    @PutMapping("/users/{id}") public ApiResponse<?> updateUser(@PathVariable long id,@Valid @RequestBody UpdateUser r) { return ok(service.updateUser(id,r)); }
    @PostMapping("/users/{id}/reset-password") public ApiResponse<?> resetPassword(@PathVariable long id) { service.resetPassword(id);return ok(null); }
    @GetMapping("/audit-logs") public ApiResponse<?> logs(@RequestParam(defaultValue="0") int page) { return ok(service.logs(page)); }
    @GetMapping("/assignees") public ApiResponse<?> assignees() { return ok(service.assignees()); }
    @GetMapping("/documents") public ApiResponse<?> documents() { return ok(service.documents()); }
    @GetMapping("/documents/page") public ApiResponse<?> documentsPage(
            @RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="10") int size,
            @RequestParam(required=false) String search,
            @RequestParam(defaultValue="createdAt") String sort,
            @RequestParam(defaultValue="DESC") String direction) { return ok(service.documentsPage(page,size,search,sort,direction)); }
    @PostMapping(value="/documents",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> upload(@Valid @RequestPart("metadata") Document r,@RequestPart("file") MultipartFile file) throws IOException {
        service.require(service.actor(),"MANAGER");
        var stored=storage.storePdf(file);
        try {
            return ok(service.createDocument(r,file.getOriginalFilename(),stored.storageKey(),stored.databaseContent(),stored.size()));
        } catch (RuntimeException error) {
            if(stored.storageKey()!=null) {
                try { storage.deleteDocument(stored.storageKey()); }
                catch (RuntimeException cleanupError) { LOG.error("Could not clean up a newly uploaded PDF after database persistence failed",cleanupError); }
            }
            throw error;
        }
    }
    @PutMapping("/documents/{id}") public ApiResponse<?> updateDocument(@PathVariable long id,@Valid @RequestBody Document r) { service.updateDocument(id,r);return ok(null); }
    @Transactional
    @DeleteMapping("/documents/{id}") public ApiResponse<?> deleteDocument(@PathVariable long id) { String key=service.deleteDocument(id);storage.deleteDocument(key);return ok(null); }
    @GetMapping("/documents/{id}/file") public ResponseEntity<Resource> file(@PathVariable long id) throws IOException {
        var doc=service.document(id);
        byte[] content=storage.readDocument(doc);
        Resource resource=new ByteArrayResource(content);
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename((String)doc.get("original_name"),StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL,"no-store").header("X-Content-Type-Options","nosniff").body(resource);
    }
    @GetMapping("/sessions") public ApiResponse<?> sessions() { return ok(service.sessions()); }
    @GetMapping("/sessions/page") public ApiResponse<?> sessionsPage(
            @RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="10") int size,
            @RequestParam(required=false) String status,
            @RequestParam(required=false) String search) { return ok(service.sessionsPage(page,size,status,search)); }
    @PostMapping("/sessions") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> session(@Valid @RequestBody Session r) { return ok(service.createSession(r)); }
    @DeleteMapping("/sessions/{id}") public ApiResponse<?> deleteSession(@PathVariable long id) { service.deleteSession(id);return ok(null); }
    @PutMapping("/sessions/{id}") public ApiResponse<?> editSession(@PathVariable long id,@Valid @RequestBody SessionEdit r) { service.editSession(id,r);return ok(null); }
    @GetMapping("/sessions/{id}/export") public ResponseEntity<Resource> exportSession(@PathVariable long id,
            @RequestParam(defaultValue="xlsx") String format,
            @RequestParam(defaultValue="vi") String lang) {
        var file=service.exportSession(id,format,!"en".equalsIgnoreCase(lang));
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(file.name(),StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL,"no-store").header("X-Content-Type-Options","nosniff").body(new ByteArrayResource(file.content()));
    }
    @PutMapping("/sessions/{id}/members") public ApiResponse<?> members(@PathVariable long id,@Valid @RequestBody Members r) { service.members(id,r);return ok(null); }
    @PatchMapping("/sessions/{id}/status") public ApiResponse<?> sessionStatus(@PathVariable long id,@Valid @RequestBody State r) { service.sessionState(id,r);return ok(null); }
    @GetMapping("/sessions/{id}/manual-ai") public ApiResponse<?> manualAiJobs(@PathVariable long id) { return ok(service.manualSessionAiJobs(id)); }
    @GetMapping("/sessions/{id}/ai-jobs") public ApiResponse<?> sessionAiJobs(@PathVariable long id) { return ok(service.sessionAiJobs(id)); }
    @PostMapping("/sessions/{id}/ai-jobs/{documentId}/retry") public ApiResponse<?> retrySessionAi(@PathVariable long id,@PathVariable long documentId) { service.retrySessionAi(id,documentId);return ok(null); }
    @PostMapping("/sessions/{id}/manual-ai/{documentId}/retry") public ApiResponse<?> retryManualAi(@PathVariable long id,@PathVariable long documentId) { service.retryManualSessionAi(id,documentId);return ok(null); }
    @PostMapping("/sessions/{id}/manual-ai/{documentId}/switch-to-manual")
    public ApiResponse<?> switchToManual(@PathVariable long id,@PathVariable long documentId,@Valid @RequestBody ManualSwitch r) {
        service.switchManualSessionToHuman(id,documentId,r.reason());return ok(null);
    }
    @GetMapping("/tasks") public ApiResponse<?> tasks(
            @RequestParam(required=false) String type,
            @RequestParam(required=false) String status,
            @RequestParam(required=false) Long sessionId,
            @RequestParam(required=false) String due,
            @RequestParam(required=false) String search) {
        return ok(service.tasks(type,status,sessionId,due,search));
    }
    @GetMapping("/tasks/{id}") public ApiResponse<?> task(@PathVariable long id) {
        var task = new java.util.LinkedHashMap<>(service.task(id));
        task.put("indicator_names", aiExtraction.indicatorNames());
        return ok(task);
    }
    @GetMapping("/tasks/{id}/ai-results") public ApiResponse<?> aiResults(@PathVariable long id) { return ok(service.aiResults(id)); }
    @GetMapping("/tasks/{id}/manual-results") public ApiResponse<?> latestManualResults(@PathVariable long id) { return ok(service.latestManualResultsForAnalyst(id)); }
    @GetMapping("/session-completion") public ApiResponse<?> sessionCompletion(@RequestParam(required=false) Long sessionId,
            @RequestParam(required=false) Long reviewCaseId) {
        return ok(reviewCaseId == null ? service.sessionCompletion(sessionId) : service.sessionCompletion(sessionId, reviewCaseId));
    }
    @PostMapping("/tasks") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> createTask(@Valid @RequestBody Task r) { return ok(service.createTask(r)); }
    @PutMapping("/tasks/{id}/assignment") public ApiResponse<?> assign(@PathVariable long id,@Valid @RequestBody Assignment r) { service.assign(id,r);return ok(null); }
    @PostMapping("/tasks/{id}/start") public ApiResponse<?> start(@PathVariable long id) { service.start(id);return ok(null); }
    @PostMapping("/tasks/{id}/run-ai") public ApiResponse<?> runAi(@PathVariable long id,@Valid @RequestBody AiRun r) { return ok(aiExtraction.enqueue(id,r.provider(),r.prompt())); }
    @GetMapping("/tasks/{taskId}/ai-jobs/{jobId}") public ApiResponse<?> aiJob(@PathVariable long taskId,@PathVariable UUID jobId) { return ok(aiExtraction.job(taskId,jobId)); }
    @PutMapping("/tasks/{id}/labels") public ApiResponse<?> labels(@PathVariable long id,@Valid @RequestBody Labels r) { service.labels(id,r);return ok(null); }
    @PutMapping("/tasks/{id}/manual-draft") public ApiResponse<?> manualDraft(@PathVariable long id,@Valid @RequestBody ManualDraft r) { return ok(service.saveManualDraft(id,r)); }
    @PutMapping("/tasks/{id}/result-draft") public ApiResponse<?> resultDraft(@PathVariable long id,@Valid @RequestBody ManualDraft r) { return ok(service.saveResultDraft(id,r)); }
    @DeleteMapping("/tasks/{id}/result-draft") public ApiResponse<?> discardResultDraft(@PathVariable long id) { service.discardResultDraft(id);return ok(null); }
    @PostMapping("/tasks/{id}/submit") public ApiResponse<?> submit(@PathVariable long id) { service.submit(id);return ok(null); }
    @PostMapping("/tasks/{id}/review") public ApiResponse<?> review(@PathVariable long id,@Valid @RequestBody Review r) { service.review(id,r);return ok(null); }
    @PatchMapping("/tasks/{id}/sections/{fieldKey}") public ApiResponse<?> section(@PathVariable long id,@PathVariable String fieldKey,@Valid @RequestBody SectionState r) { return ok(service.sectionState(id,fieldKey,r)); }
    @PostMapping("/work-time/start") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> startWorkTime(@Valid @RequestBody WorkTimeStart r) { return ok(service.startWorkTime(r)); }
    @PostMapping("/work-time/{id}/heartbeat") public ApiResponse<?> heartbeat(@PathVariable long id) { return ok(service.heartbeat(id)); }
    @PostMapping("/work-time/{id}/stop") public ApiResponse<?> stopWorkTime(@PathVariable long id,@Valid @RequestBody WorkTimeStop r) { return ok(service.stopWorkTime(id,r)); }
    @GetMapping("/review-cases") public ApiResponse<?> reviewCases(@RequestParam(required=false) String status) { return ok(service.reviewCases(status)); }
    @GetMapping("/review-cases/{id}") public ApiResponse<?> reviewCase(@PathVariable long id) { return ok(service.reviewCase(id)); }
    @PostMapping("/review-cases") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> createReviewCase(@Valid @RequestBody ReviewCaseCreate r) { return ok(service.createReviewCase(r)); }
    @PutMapping("/review-cases/{id}/fields/{fieldKey}") public ApiResponse<?> reviewField(@PathVariable long id,@PathVariable String fieldKey,@Valid @RequestBody ReviewFieldDecision r) { return ok(service.saveReviewField(id,fieldKey,r)); }
    @PostMapping("/review-cases/{id}/complete") public ApiResponse<?> completeReviewCase(@PathVariable long id) { return ok(service.completeReviewCase(id)); }
    @PutMapping("/analysis/tasks/{id}/fields/{fieldKey}") public ApiResponse<?> analysisField(@PathVariable long id,@PathVariable String fieldKey,@Valid @RequestBody AnalysisFieldAction r) { return ok(service.saveAnalysisField(id,fieldKey,r)); }
    @PostMapping("/analysis/complete") public ApiResponse<?> completeAnalysis(@Valid @RequestBody AnalysisComplete r) { return ok(service.completeAnalysis(r.sessionId())); }
    @GetMapping("/terms") public ApiResponse<?> terms() { return ok(service.terms()); }
    @PostMapping("/terms") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> createTerm(@Valid @RequestBody Term r) { return ok(service.saveTerm(null,r)); }
    @PutMapping("/terms/{id}") public ApiResponse<?> updateTerm(@PathVariable long id,@Valid @RequestBody Term r) { return ok(service.saveTerm(id,r)); }
    @DeleteMapping("/terms/{id}") public ApiResponse<?> deleteTerm(@PathVariable long id) { service.deleteTerm(id);return ok(null); }
    @GetMapping("/term-audit-logs") public ApiResponse<?> termAuditLogs(@RequestParam(required=false) Long userId,@RequestParam(required=false) Long termId) { return ok(service.termAuditLogs(userId,termId)); }
    @GetMapping("/prompts") public ApiResponse<?> prompts() { return ok(service.prompts()); }
    @GetMapping("/prompts/options") public ApiResponse<?> promptOptions() { return ok(service.promptOptions()); }
    @GetMapping("/prompts/system-default") public ApiResponse<?> systemPrompt() {
        service.require(service.actor(), "AI_LABELER", "MANUAL_LABELER");
        return ok(aiExtraction.systemPrompt());
    }
    @PostMapping("/prompts") @ResponseStatus(HttpStatus.CREATED) public ApiResponse<?> createPrompt(@Valid @RequestBody Prompt r) { return ok(service.savePrompt(null,r)); }
    @PutMapping("/prompts/{id}") public ApiResponse<?> updatePrompt(@PathVariable long id,@Valid @RequestBody Prompt r) { return ok(service.savePrompt(id,r)); }
    @DeleteMapping("/prompts/{id}") public ApiResponse<?> deletePrompt(@PathVariable long id) { service.deletePrompt(id);return ok(null); }
    @GetMapping("/statistics") public ApiResponse<?> statistics(
            @RequestParam(required=false) Long sessionId,
            @RequestParam(required=false) String assistanceMode,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ok(assistanceMode == null ? service.statistics(sessionId,from,to)
                : service.statistics(sessionId,from,to,assistanceMode));
    }
}
