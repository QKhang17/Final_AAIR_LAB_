package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import vn.edu.aair.extraction.AiRateLimiter;
import vn.edu.aair.documents.DocumentStorage;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class AiExtractionService {
    private static final Logger LOG = LoggerFactory.getLogger(AiExtractionService.class);
    private static final int MAX_REPORT_CHARACTERS = 600_000;
    private static final String PDF_INSTRUCTIONS = """
            The report is in the attached PDF. Some or all pages are scanned images, so read every page visually (OCR)
            instead of relying on hidden text. Keep Vietnamese diacritics exactly as printed.
            Copy every digit of an amount: '.' and ',' are thousands separators, and parentheses mean a negative number.
            Read amounts from the row and period column they belong to. If a digit is unreadable, return null; never guess.
            Never calculate a total or a difference from other amounts: copy the number printed in its own row, even if it does not add up.
            Use the PDF page number, starting at 1, as source_page.""";
    private static final java.util.regex.Pattern UNACCENTED_PHRASES = java.util.regex.Pattern.compile(
            "\\b(cong ty|bao cao|tai chinh|loi nhuan|tai san|chi phi|von chu so huu)\\b");
    private static final String DEFAULT_PROMPT = "prompts/financial-report-25-indicators.txt";

    private final WorkspaceService workspace;
    private final AiRateLimiter rateLimiter;
    private final ObjectMapper json;
    private final JdbcTemplate db;
    private final DocumentStorage documentStorage;
    private final TransactionTemplate writes;
    private final Executor jobExecutor;
    private final AtomicInteger activeJobs = new AtomicInteger();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    private final Map<String, Provider> providers;
    @Value("${EXTRACTION_CRITERIA_FILE:}")
    private String criteriaFile;

    public AiExtractionService(
            WorkspaceService workspace,
            DocumentStorage documentStorage,
            ObjectMapper json,
            JdbcTemplate db,
            PlatformTransactionManager transactionManager,
            AiRateLimiter rateLimiter,
            @Qualifier("aiJobExecutor") Executor jobExecutor,
            @Value("${GEMINI_API_KEY:${app.ai.gemini.api-key:}}") String geminiKey,
            @Value("${GEMINI_MODEL:${app.ai.gemini.model:gemini-3.5-flash-lite}}") String geminiModel,
            @Value("${GROQ_API_KEY:${app.ai.groq.api-key:}}") String groqKey,
            @Value("${app.ai.groq.model:llama-3.3-70b-versatile}") String groqModel,
            @Value("${OPENAI_API_KEY:${app.ai.openai.api-key:}}") String openAiKey,
            @Value("${app.ai.openai.model:gpt-5}") String openAiModel,
            @Value("${ANTHROPIC_API_KEY:${app.ai.claude.api-key:}}") String claudeKey,
            @Value("${app.ai.claude.model:claude-sonnet-4-6}") String claudeModel) {
        this.workspace = workspace;
        this.documentStorage = documentStorage;
        this.rateLimiter = rateLimiter;
        this.json = json;
        this.db = db;
        this.writes = new TransactionTemplate(transactionManager);
        this.jobExecutor = jobExecutor;
        this.providers = Map.of(
                "Gemini", new Provider(geminiKey, geminiModel),
                "Groq", new Provider(groqKey, groqModel),
                "ChatGPT", new Provider(openAiKey, openAiModel),
                "Claude", new Provider(claudeKey, claudeModel));
    }

    public Map<String, Object> run(long taskId, String providerName, String promptOverride) {
        return execute(taskId, providerName, promptOverride, true, null);
    }

    private Map<String, Object> execute(long taskId, String providerName, String promptOverride,
                                        boolean enforceRateLimit, UUID requestedRunId) {
        var actor = workspace.actor();
        workspace.require(actor, "AI_LABELER", "MANUAL_LABELER", "RESULT_ANALYST");
        var task = workspace.task(taskId);
        if (requestedRunId != null) {
            // A worker may restart after results commit but before the job is marked complete.
            // Reuse that run without calling the provider again.
            var saved = db.queryForList("""
                    SELECT model, COUNT(*) AS total FROM ai_labeler_results
                    WHERE run_id=? AND task_id=? GROUP BY model
                    """, requestedRunId, taskId);
            if (!saved.isEmpty()) {
                var result = new LinkedHashMap<String,Object>();
                result.put("runId", requestedRunId.toString());
                result.put("model", saved.getFirst().get("model"));
                result.put("savedResults", saved.getFirst().get("total"));
                return result;
            }
        }
        if (actor.role().equals("MANUAL_LABELER") && task.containsKey("manual_ai"))
            throw WorkspaceService.error(HttpStatus.CONFLICT, "This document uses the session AI result");
        if (!Set.of("AI", "MANUAL").contains(String.valueOf(task.get("task_type"))))
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST, "This task type does not support model runs");
        validateWorkflow(actor, task);

        if (enforceRateLimit && !rateLimiter.tryAcquire(actor.id())) {
            throw WorkspaceService.error(HttpStatus.TOO_MANY_REQUESTS, "AI run limit reached. Please try again later.");
        }
        var document = workspace.document(((Number) task.get("document_id")).longValue());
        byte[] pdf = documentStorage.readDocument(document);
        if (pdf.length == 0) throw WorkspaceService.error(HttpStatus.CONFLICT, "This document has no PDF data");

        PdfContent pdfContent = extractPdfText(pdf);
        String promptTemplate = promptOverride != null && !promptOverride.isBlank()
                ? promptOverride
                : actor.role().equals("MANUAL_LABELER") || actor.role().equals("RESULT_ANALYST")
                ? defaultPrompt() : configuredPrompt(providerName);
        // Groq accepts text only, so it may still run when nearly every page is readable.
        boolean useText = pdfContent.completeText() || "Groq".equals(providerName) && pdfContent.mostlyText();
        String reportInput = useText ? pdfContent.text() : PDF_INSTRUCTIONS;
        String prompt = withCriteria(promptTemplate, reportInput);
        byte[] attachedPdf = useText ? null : pdf;
        Map<String, Object> result;
        List<Map<String, Object>> labels;
        var provider = providers.get(providerName);
        if (provider == null) throw WorkspaceService.error(HttpStatus.BAD_REQUEST, "Invalid AI provider");
        if (provider.apiKey() == null || provider.apiKey().isBlank())
            throw WorkspaceService.error(HttpStatus.CONFLICT, "No API key is configured for " + providerName);
        labels = runSingle(providerName, provider, prompt, attachedPdf);
        if (attachedPdf != null && "Gemini".equals(providerName)) readAmountsAgain(provider, pdf, labels);
        ExtractionChecks.apply(labels, pdfContent.text());
        if (labels.isEmpty())
            throw WorkspaceService.error(HttpStatus.BAD_GATEWAY, "AI could not extract any indicators from the document");
        result = new LinkedHashMap<>();
        result.put("provider", providerName);
        result.put("model", provider.model());
        result.put("labels", labels);

        UUID runId = writes.execute(transaction -> {
            var currentActor = workspace.actor();
            if (!actor.equals(currentActor))
                throw WorkspaceService.error(HttpStatus.FORBIDDEN, "Your permission to run this task has changed");
            workspace.lockAiTask(taskId);
            var current = workspace.task(taskId);
            validateWorkflow(currentActor, current);
            return saveResults(taskId, WorkspaceService.id(document, "id"), currentActor, labels, requestedRunId);
        });
        result.put("runId", runId.toString());
        result.put("savedResults", labels.size());
        result.put("createdByUsername", actor.username());
        return result;
    }

    @Transactional
    public Map<String,Object> enqueue(long taskId, String providerName, String promptOverride) {
        var actor=workspace.actor();
        workspace.require(actor,"AI_LABELER","MANUAL_LABELER","RESULT_ANALYST");
        var task=workspace.task(taskId);
        if (!actor.role().equals("RESULT_ANALYST") && task.get("session_id") != null)
            throw WorkspaceService.error(HttpStatus.CONFLICT,"AI extraction is started when the session is created. Review the stored result.");
        if (actor.role().equals("MANUAL_LABELER") && task.containsKey("manual_ai"))
            throw WorkspaceService.error(HttpStatus.CONFLICT, "This document uses the session AI result");
        if(!Set.of("AI","MANUAL").contains(String.valueOf(task.get("task_type"))))
            throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"This task type does not support model runs");
        validateWorkflow(actor,task);
        var provider=providers.get(providerName);
        if(provider==null) throw WorkspaceService.error(HttpStatus.BAD_REQUEST,"Invalid AI provider");
        if(provider.apiKey()==null||provider.apiKey().isBlank())
            throw WorkspaceService.error(HttpStatus.CONFLICT,"No API key is configured for "+providerName);

        var active=db.queryForList("SELECT * FROM ai_extraction_jobs WHERE task_id=? AND status IN ('PENDING','RUNNING') ORDER BY created_at,id LIMIT 1",taskId);
        if(!active.isEmpty()) return jobView(active.getFirst());
        if(!rateLimiter.tryAcquire(actor.id()))
            throw WorkspaceService.error(HttpStatus.TOO_MANY_REQUESTS,"AI run limit reached. Please try again later.");

        UUID id=UUID.randomUUID();
        var inserted=db.queryForList("""
                INSERT INTO ai_extraction_jobs(id,task_id,requested_by,requested_username,provider,prompt_override)
                VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING *
                """,id,taskId,actor.id(),actor.username(),providerName,promptOverride);
        if(inserted.isEmpty()) {
            active=db.queryForList("SELECT * FROM ai_extraction_jobs WHERE task_id=? AND status IN ('PENDING','RUNNING') ORDER BY created_at,id LIMIT 1",taskId);
            if(active.isEmpty()) throw WorkspaceService.error(HttpStatus.CONFLICT,"Unable to queue the AI request. Try again.");
            return jobView(active.getFirst());
        }
        return jobView(inserted.getFirst());
    }

    public Map<String,Object> job(long taskId, UUID jobId) {
        var actor=workspace.actor();
        workspace.require(actor,"AI_LABELER","MANUAL_LABELER","RESULT_ANALYST");
        workspace.task(taskId);
        var rows=db.queryForList("SELECT * FROM ai_extraction_jobs WHERE id=? AND task_id=? AND requested_by=?",jobId,taskId,actor.id());
        if(rows.isEmpty()) throw WorkspaceService.error(HttpStatus.NOT_FOUND,"The AI job was not found");
        return jobView(rows.getFirst());
    }

    private Map<String,Object> jobView(Map<String,Object> row) {
        var result=new LinkedHashMap<String,Object>();
        result.put("jobId",String.valueOf(row.get("id")));
        result.put("taskId",row.get("task_id"));
        result.put("status",row.get("status"));
        result.put("provider",row.get("provider"));
        result.put("attempt",row.get("attempt_count"));
        result.put("runId",row.get("result_run_id")==null?null:String.valueOf(row.get("result_run_id")));
        result.put("model",row.get("result_model"));
        result.put("savedResults",row.get("saved_results"));
        result.put("error",row.get("error_message"));
        return result;
    }

    @Scheduled(fixedDelayString="${app.ai.jobs.poll-delay-ms:500}")
    public void dispatchPendingJobs() {
        for(int slot=0;slot<4;slot++) {
            if(activeJobs.incrementAndGet()>4) { activeJobs.decrementAndGet(); return; }
            boolean manualFirst=slot%2==0;
            var job=manualFirst ? claimManualJob() : claimNextJob();
            if(job==null) job=manualFirst ? claimNextJob() : claimManualJob();
            if(job==null) { activeJobs.decrementAndGet(); return; }
            var claimed=job;
            boolean manual=claimed.containsKey("session_id");
            try { jobExecutor.execute(()->{ if(manual) processManualJob(claimed); else processJob(claimed); }); }
            catch(RejectedExecutionException error) {
                if(manual) db.update("UPDATE manual_session_ai_jobs SET status='PENDING',started_at=NULL,attempt_count=attempt_count-1 WHERE id=? AND status='RUNNING' AND attempt_count=?",claimed.get("id"),claimed.get("attempt_count"));
                else deferClaimedJob(UUID.fromString(String.valueOf(claimed.get("id"))));
                activeJobs.decrementAndGet();
                LOG.warn("AI job {} could not be dispatched to the worker pool",claimed.get("id"),error);
                return;
            }
        }
    }

    private Map<String,Object> claimManualJob() {
        return writes.execute(transaction -> {
            db.update("""
                    UPDATE manual_session_ai_jobs SET status='FAILED',finished_at=CURRENT_TIMESTAMP,
                        error_message='AI extraction timed out. Please retry.'
                    WHERE status='RUNNING' AND attempt_count>=4
                      AND started_at<=CURRENT_TIMESTAMP-INTERVAL '10 minutes'
                    """);
            var rows=db.queryForList("""
                    WITH candidate AS (
                        SELECT j.id FROM manual_session_ai_jobs j
                        WHERE ((j.status='PENDING' AND j.next_attempt_at<=CURRENT_TIMESTAMP)
                           OR (j.status='RUNNING' AND j.attempt_count<4 AND j.started_at<=CURRENT_TIMESTAMP-INTERVAL '10 minutes'))
                          AND EXISTS (SELECT 1 FROM annotation_tasks t WHERE t.session_id=j.session_id
                            AND t.document_id=j.document_id AND t.task_type='MANUAL' AND t.assistance_mode='AI_ASSISTED')
                        ORDER BY created_at,id FOR UPDATE SKIP LOCKED LIMIT 1
                    )
                    UPDATE manual_session_ai_jobs j SET status='RUNNING',attempt_count=j.attempt_count+1,
                        started_at=CURRENT_TIMESTAMP,error_message=NULL
                    FROM candidate c WHERE j.id=c.id
                    RETURNING j.id,j.session_id,j.document_id,j.attempt_count
                    """);
            return rows.isEmpty()?null:rows.getFirst();
        });
    }

    private void processManualJob(Map<String,Object> job) {
        UUID id=UUID.fromString(String.valueOf(job.get("id")));
        long sessionId=((Number)job.get("session_id")).longValue();
        long documentId=((Number)job.get("document_id")).longValue();
        int attempt=((Number)job.get("attempt_count")).intValue();
        try {
            // The job was created in the same transaction as the authorized MANUAL session.
            var documents=db.queryForList("""
                    SELECT d.* FROM documents d JOIN annotation_sessions s ON s.id=?
                    WHERE d.id=? AND s.session_type='MANUAL' AND s.status IN ('DRAFT','ACTIVE')
                      AND EXISTS (SELECT 1 FROM annotation_tasks t WHERE t.session_id=s.id AND t.document_id=d.id
                        AND t.task_type='MANUAL' AND t.assistance_mode='AI_ASSISTED')
                    """,sessionId,documentId);
            if(documents.isEmpty()) throw WorkspaceService.error(HttpStatus.CONFLICT,"Session or document is unavailable");
            var provider=providers.get("Gemini");
            if(provider.apiKey()==null||provider.apiKey().isBlank())
                throw WorkspaceService.error(HttpStatus.CONFLICT,"Gemini API key is not configured");
            byte[] pdf=documentStorage.readDocument(documents.getFirst());
            if(pdf.length==0) throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY,"Document has no PDF data");
            var content=extractPdfText(pdf);
            String input=content.completeText()?content.text():PDF_INSTRUCTIONS;
            String answer=callGemini(provider,withCriteria(defaultPrompt(),input),content.completeText()?null:pdf,1);
            var labels=parseLabels(answer);
            if(!content.completeText()) readAmountsAgain(provider,pdf,labels);
            ExtractionChecks.apply(labels,content.text());
            if(labels.isEmpty()) throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY,"AI could not extract any indicators from the document");
            labels.forEach(label->{label.put("provider","Gemini");label.put("model",provider.model());});
            String serialized=json.writeValueAsString(labels);
            writes.executeWithoutResult(transaction->{
                var session=db.queryForList("SELECT status FROM annotation_sessions WHERE id=? FOR SHARE",sessionId);
                if(session.isEmpty()||"CLOSED".equals(session.getFirst().get("status")))
                    throw WorkspaceService.error(HttpStatus.CONFLICT,"Session is closed or unavailable");
                db.update("""
                        UPDATE manual_session_ai_jobs SET status='COMPLETED',result_model=?,result_labels=CAST(? AS jsonb),
                            finished_at=CURRENT_TIMESTAMP,error_message=NULL
                        WHERE id=? AND status='RUNNING' AND attempt_count=?
                        """,provider.model(),serialized,id,attempt);
            });
        } catch(Exception error) {
            LOG.warn("Manual session AI job {} failed",id,error);
            boolean retryable=error instanceof IOException || error instanceof vn.edu.aair.exception.AuthException auth
                    && Set.of(HttpStatus.SERVICE_UNAVAILABLE,HttpStatus.BAD_GATEWAY,HttpStatus.GATEWAY_TIMEOUT,HttpStatus.TOO_MANY_REQUESTS).contains(auth.getStatus());
            if(error instanceof InterruptedException) Thread.currentThread().interrupt();
            if(retryable&&attempt<4) {
                db.update("""
                        UPDATE manual_session_ai_jobs SET status='PENDING',started_at=NULL,
                            next_attempt_at=CURRENT_TIMESTAMP+CASE WHEN attempt_count=1 THEN INTERVAL '2 seconds'
                                WHEN attempt_count=2 THEN INTERVAL '5 seconds' ELSE INTERVAL '10 seconds' END
                        WHERE id=? AND status='RUNNING' AND attempt_count=?
                        """,id,attempt);
            } else {
                String message=manualFailureMessage(error);
                db.update("""
                        UPDATE manual_session_ai_jobs SET status='FAILED',finished_at=CURRENT_TIMESTAMP,error_message=?
                        WHERE id=? AND status='RUNNING' AND attempt_count=?
                        """,message,id,attempt);
            }
        } finally { activeJobs.decrementAndGet(); }
    }

    static String manualFailureMessage(Exception error) {
        if(error instanceof vn.edu.aair.exception.AuthException auth) {
            String message=auth.getMessage();
            if("Gemini API key is not configured".equals(message)) return "Gemini API key is not configured.";
            if(message!=null && message.startsWith("Gemini authentication failed.")) return "Gemini rejected the API credentials.";
            if(message!=null && message.startsWith("Gemini model is unavailable.")) return "The configured Gemini model is unavailable.";
            if(message!=null && message.contains("rate limit")) return "Gemini rate limit was reached.";
            if(message!=null && (message.contains("PDF content") || message.contains("no PDF data"))) return "The PDF could not be read.";
            if(message!=null && message.contains("too long")) return "The PDF exceeds the extraction size limit.";
            if(message!=null && message.contains("without a valid source_page")) return "AI returned an indicator without a valid source page.";
            if(message!=null && message.contains("unexpected format")) return "AI returned an invalid JSON response.";
            if(message!=null && message.contains("any indicators")) return "AI found no usable indicators in the PDF.";
            if(message!=null && message.contains("Session")) return "The session or document is unavailable.";
        }
        return "AI extraction failed. Check the server log before retrying.";
    }

    private Map<String,Object> claimNextJob() {
        return writes.execute(transaction -> {
            db.update("""
                    UPDATE ai_extraction_jobs SET status='FAILED',finished_at=CURRENT_TIMESTAMP,
                           error_message='AI extraction failed. Please try again.'
                    WHERE status='RUNNING' AND attempt_count>=3
                      AND started_at<=CURRENT_TIMESTAMP-INTERVAL '10 minutes'
                    """);
            var rows=db.queryForList("""
                    WITH candidate AS (
                        SELECT id FROM ai_extraction_jobs
                        WHERE (status='PENDING' AND next_attempt_at<=CURRENT_TIMESTAMP)
                           OR (status='RUNNING' AND attempt_count<3
                               AND started_at<=CURRENT_TIMESTAMP-INTERVAL '10 minutes')
                        ORDER BY created_at,id
                        FOR UPDATE SKIP LOCKED
                        LIMIT 1
                    )
                    UPDATE ai_extraction_jobs j
                    SET status='RUNNING',attempt_count=j.attempt_count+1,started_at=CURRENT_TIMESTAMP,error_message=NULL
                    FROM candidate c WHERE j.id=c.id
                    RETURNING j.id,j.task_id,j.requested_username,j.provider,j.prompt_override,j.attempt_count
                    """);
            return rows.isEmpty()?null:rows.getFirst();
        });
    }

    private void deferClaimedJob(UUID jobId) {
        db.update("UPDATE ai_extraction_jobs SET status='PENDING',started_at=NULL,next_attempt_at=CURRENT_TIMESTAMP WHERE id=? AND status='RUNNING'",jobId);
    }

    private void processJob(Map<String,Object> job) {
        var context=SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(String.valueOf(job.get("requested_username")),null,List.of()));
        SecurityContextHolder.setContext(context);
        UUID jobId=UUID.fromString(String.valueOf(job.get("id")));
        try {
            var result=execute(((Number)job.get("task_id")).longValue(),String.valueOf(job.get("provider")),
                    job.get("prompt_override")==null?null:String.valueOf(job.get("prompt_override")),false,jobId);
            db.update("""
                    UPDATE ai_extraction_jobs SET status='COMPLETED',result_run_id=?,result_model=?,saved_results=?,
                           finished_at=CURRENT_TIMESTAMP,error_message=NULL WHERE id=? AND status='RUNNING'
                    """,UUID.fromString(String.valueOf(result.get("runId"))),result.get("model"),result.get("savedResults"),jobId);
        } catch(Exception error) {
            LOG.warn("AI extraction job {} failed",jobId,error);
            int attempt=((Number)job.get("attempt_count")).intValue();
            boolean retryable=error instanceof vn.edu.aair.exception.AuthException auth
                    && Set.of(HttpStatus.SERVICE_UNAVAILABLE,HttpStatus.BAD_GATEWAY,HttpStatus.GATEWAY_TIMEOUT,HttpStatus.TOO_MANY_REQUESTS).contains(auth.getStatus());
            if(retryable&&attempt<3) {
                db.update("""
                        UPDATE ai_extraction_jobs SET status='PENDING',started_at=NULL,
                               next_attempt_at=CURRENT_TIMESTAMP+CASE WHEN attempt_count=1 THEN INTERVAL '2 seconds' ELSE INTERVAL '5 seconds' END,
                               error_message='Retrying AI extraction.' WHERE id=? AND status='RUNNING'
                        """,jobId);
            } else {
                String failureMessage = "AI extraction failed. Please try again.";
                if (error instanceof vn.edu.aair.exception.AuthException auth && auth.getMessage() != null && !auth.getMessage().isBlank()) {
                    failureMessage = auth.getMessage().replaceAll("\\s+", " ").trim();
                    if (failureMessage.length() > 450) failureMessage = failureMessage.substring(0, 450);
                }
                db.update("""
                        UPDATE ai_extraction_jobs SET status='FAILED',finished_at=CURRENT_TIMESTAMP,
                               error_message=? WHERE id=? AND status='RUNNING'
                        """,failureMessage,jobId);
            }
        } finally {
            SecurityContextHolder.clearContext();
            activeJobs.decrementAndGet();
        }
    }

    private void validateWorkflow(WorkspaceService.Actor actor, Map<String,Object> task) {
        String status = String.valueOf(task.get("status"));
        if ("RESULT_ANALYST".equals(actor.role())) {
            if (Set.of("SUBMITTED", "APPROVED", "IN_PROGRESS").contains(status)) return;
        } else if (Set.of("PENDING", "REJECTED", "IN_PROGRESS").contains(status)
                && (task.get("session_id") == null || "ACTIVE".equals(task.get("session_status")))) {
            return;
        }
        throw WorkspaceService.error(HttpStatus.CONFLICT, "The task or session status does not allow an AI run");
    }

    private List<Map<String, Object>> runSingle(String name, Provider provider, String prompt, byte[] pdf) {
        var labels = parseLabels(callProvider(name, provider, prompt, pdf));
        labels.forEach(label -> {
            label.put("provider", name);
            label.put("model", provider.model());
        });
        return labels;
    }

    private UUID saveResults(long taskId, long documentId, WorkspaceService.Actor actor,
                             List<Map<String, Object>> labels, UUID requestedRunId) {
        UUID runId = requestedRunId == null ? UUID.randomUUID() : requestedRunId;
        String table = actor.role().equals("MANUAL_LABELER") ? "manual_labeler_results" : "ai_labeler_results";
        db.update("DELETE FROM " + table + " WHERE run_id=?", runId);
        String sql = """
                INSERT INTO %s
                    (run_id, task_id, document_id, provider, model, indicator_name, indicator_value,
                     unit, source_page, source_label, confidence, created_by, created_by_username)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """.formatted(table);
        for (var label : labels) {
            db.update(sql,
                    runId,
                    taskId,
                    documentId,
                    label.get("provider"),
                    label.get("model"),
                    label.get("labelName"),
                    label.get("rawValue"),
                    label.get("unit"),
                    label.get("sourcePage"),
                    label.get("sourceLabel"),
                    label.get("confidence"),
                    actor.id(),
                    actor.username());
        }
        return runId;
    }

    private static BigDecimal confidence(Map<String, Object> label) {
        Object value = label.get("confidence");
        return value instanceof BigDecimal decimal ? decimal
                : value instanceof Number number ? BigDecimal.valueOf(number.doubleValue()) : BigDecimal.ZERO;
    }

    PdfContent extractPdfText(byte[] pdf) {
        try (var document = Loader.loadPDF(pdf)) {
            var stripper = new PDFTextStripper();
            var output = new StringBuilder();
            int textCharacters = 0, readablePages = 0;
            boolean scannedPage = false;
            for (int page = 1; page <= document.getNumberOfPages(); page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                String pageText = stripper.getText(document);
                output.append("\n\n=== PAGE ").append(page).append(" ===\n")
                        .append(pageText);
                int pageCharacters=pageText.strip().length();
                textCharacters += pageCharacters;
                if(pageCharacters>=100) readablePages++;
                else if(!scannedPage) scannedPage=hasScannedImage(document.getPage(page-1));
                if (output.length() > MAX_REPORT_CHARACTERS)
                    throw WorkspaceService.error(HttpStatus.PAYLOAD_TOO_LARGE,
                            "The PDF is too long to process in one AI run");
            }
            // A text cover page can hide scanned financial statements on later pages.
            boolean searchable=textCharacters>=100;
            boolean mostlyText=searchable && readablePages*5>=document.getNumberOfPages()*4;
            boolean completeText=mostlyText && !scannedPage && !hasCorruptText(output);
            return new PdfContent(output.toString(),searchable,mostlyText,completeText);
        } catch (IOException error) {
            throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY, "Could not read the PDF content");
        }
    }

    /** A page with almost no text but a page-sized image, possibly split into strips. */
    private static boolean hasScannedImage(PDPage page) throws IOException {
        var resources = page.getResources();
        if (resources == null) return false;
        long pixels = 0;
        for (var name : resources.getXObjectNames()) {
            if (!resources.isImageXObject(name)) continue;
            if (resources.getXObject(name) instanceof PDImageXObject image)
                pixels += (long) image.getWidth() * image.getHeight();
        }
        return pixels >= 500_000;
    }

    /** Scanners can embed a hidden text layer that lost its Vietnamese diacritics. */
    static boolean hasCorruptText(CharSequence text) {
        String value = Normalizer.normalize(text, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
        long letters = value.codePoints().filter(Character::isLetter).count();
        if (letters == 0) return false;
        long broken = value.codePoints().filter(character -> character == 0xFFFD).count();
        if (broken * 100 > letters) return true;
        long accented = value.codePoints().filter(character -> character > 0x7F && Character.isLetter(character)).count();
        if (accented * 20 > letters) return false;
        return UNACCENTED_PHRASES.matcher(value).results().map(java.util.regex.MatchResult::group).distinct().count() >= 3;
    }

    private String defaultPrompt() {
        try (var stream = new ClassPathResource(DEFAULT_PROMPT).getInputStream()) {
            return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException error) {
            throw WorkspaceService.error(HttpStatus.INTERNAL_SERVER_ERROR, "Could not load the financial extraction prompt");
        }
    }

    private String criteriaText() {
        return ExtractionCriteria.read(criteriaFile);
    }

    public Map<String,String> indicatorNames() {
        var names = new LinkedHashMap<String,String>();
        for (String line : criteriaText().split("\\R")) {
            if (!line.strip().startsWith("| `")) continue;
            String[] columns = line.split("\\|", -1);
            if (columns.length < 6) continue;
            String key = columns[1].strip().replace("`", "");
            if (key.matches("[a-z0-9_]+"))
                names.put(key, columns[3].strip() + " / " + columns[2].strip());
        }
        return names;
    }

    private String withCriteria(String template, String reportText) {
        String marker = "\n\n--- END OF REPORT / KẾT THÚC BÁO CÁO ---\n\n";
        int existing = template.indexOf(marker);
        if (existing >= 0) template = template.substring(0, existing);
        return template.replace("{{REPORT_TEXT}}", reportText) + marker
                + "The following bilingual criteria are authoritative for indicator definitions and extraction rules. "
                + "If earlier prompt text conflicts, follow these criteria.\n\n" + criteriaText() + ExtractionChecks.PROMPT;
    }
    public String systemPrompt() {
        workspace.require(workspace.actor(), "AI_LABELER", "MANUAL_LABELER");
        return withCriteria(defaultPrompt(), "{{REPORT_TEXT}}");
    }

    private String configuredPrompt(String providerName) {
        var prompts = workspace.prompts();
        for (var prompt : prompts) {
            if (Boolean.TRUE.equals(prompt.get("is_active"))
                    && providerName.equalsIgnoreCase(String.valueOf(prompt.get("model"))))
                return String.valueOf(prompt.get("content"));
        }
        for (var prompt : prompts) {
            if (Boolean.TRUE.equals(prompt.get("is_active"))
                    && "Vietnamese Financial Report - 25 Indicators".equals(prompt.get("name")))
                return String.valueOf(prompt.get("content"));
        }
        return defaultPrompt();
    }

    /**
     * Small digits are easily misread when a model reads a whole scanned report at once.
     * Read the amounts again from enlarged pictures of their pages. This step is optional:
     * when it fails, the first reading is kept.
     */
    private void readAmountsAgain(Provider provider, byte[] pdf, List<Map<String, Object>> labels) {
        var targets = ExtractionChecks.scannedAmounts(labels);
        if (targets.isEmpty()) return;
        try {
            var body = json.createObjectNode();
            var parts = body.putArray("contents").addObject().putArray("parts");
            parts.addObject().put("text", ExtractionChecks.secondReadingPrompt(targets));
            for (var picture : pagePictures(pdf, targets.stream().map(label -> (Integer) label.get("sourcePage")).distinct().sorted().toList())) {
                parts.addObject().put("text", "PDF page " + picture.page() + ", " + picture.part());
                var inline = parts.addObject().putObject("inline_data");
                inline.put("mime_type", "image/jpeg");
                inline.put("data", Base64.getEncoder().encodeToString(picture.jpeg()));
            }
            body.putObject("generationConfig").put("responseMimeType", "application/json");
            var request = request("https://generativelanguage.googleapis.com/v1beta/models/" + encodePath(provider.model()) + ":generateContent", body)
                    .header("x-goog-api-key", provider.apiKey()).build();
            ExtractionChecks.applySecondReading(targets, json.readTree(extractGeminiText(send("Gemini", request, 1))));
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE, "The AI request was interrupted");
        } catch (Exception error) {
            LOG.warn("The second reading of scanned amounts was skipped: {}", error.toString());
        }
    }

    record PagePicture(int page, String part, byte[] jpeg) {}

    /** Every page as two overlapping halves, so that the digits stay large enough to read. */
    static List<PagePicture> pagePictures(byte[] pdf, List<Integer> pages) throws IOException {
        var pictures = new ArrayList<PagePicture>();
        try (var document = Loader.loadPDF(pdf)) {
            var renderer = new PDFRenderer(document);
            for (int page : pages) {
                if (page > document.getNumberOfPages()) continue;
                var box = document.getPage(page - 1).getCropBox();
                float scale = Math.min(200f / 72, 3000f / Math.max(box.getWidth(), box.getHeight()));
                var image = renderer.renderImage(page - 1, scale, ImageType.RGB);
                int half = image.getHeight() * 11 / 20;
                pictures.add(new PagePicture(page, "top half", jpeg(image.getSubimage(0, 0, image.getWidth(), half))));
                pictures.add(new PagePicture(page, "bottom half", jpeg(image.getSubimage(0, image.getHeight() - half, image.getWidth(), half))));
            }
        }
        return pictures;
    }

    private static byte[] jpeg(BufferedImage image) throws IOException {
        var output = new ByteArrayOutputStream();
        if (!ImageIO.write(image, "jpg", output)) throw new IOException("No JPEG writer is available");
        return output.toByteArray();
    }

    private String callProvider(String name, Provider provider, String prompt, byte[] pdf) {
        try {
            return switch (name) {
                case "Gemini" -> callGemini(provider, prompt, pdf);
                case "Groq" -> {
                    if (pdf != null) throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY,
                            "Groq cannot process scanned PDFs directly. Choose Gemini, ChatGPT, or Claude");
                    yield callOpenAiCompatible("https://api.groq.com/openai/v1/chat/completions", provider, prompt);
                }
                case "ChatGPT" -> callOpenAi(provider, prompt, pdf);
                case "Claude" -> callClaude(provider, prompt, pdf);
                default -> throw WorkspaceService.error(HttpStatus.BAD_REQUEST, "Invalid AI provider");
            };
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE, "The AI request was interrupted");
        } catch (IOException error) {
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE, "Could not connect to the " + name);
        }
    }

    private String callGemini(Provider provider, String prompt, byte[] pdf) throws IOException, InterruptedException {
        return callGemini(provider,prompt,pdf,3);
    }

    private String callGemini(Provider provider, String prompt, byte[] pdf, int maxAttempts) throws IOException, InterruptedException {
        var body = json.createObjectNode();
        var content = body.putArray("contents").addObject();
        var parts = content.putArray("parts");
        parts.addObject().put("text", prompt);
        if (pdf != null) {
            var inline = parts.addObject().putObject("inline_data");
            inline.put("mime_type", "application/pdf");
            inline.put("data", Base64.getEncoder().encodeToString(pdf));
        }
        body.putObject("generationConfig").put("responseMimeType", "application/json");
        String model = encodePath(provider.model());
        var request = request("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", body)
                .header("x-goog-api-key", provider.apiKey()).build();
        JsonNode response = send("Gemini", request, maxAttempts);
        return extractGeminiText(response);
    }

    static String extractGeminiText(JsonNode response) {
        JsonNode parts = response.path("candidates").path(0).path("content").path("parts");
        String fallback = "";
        if (parts.isArray()) {
            String answer = "";
            for (JsonNode part : parts) {
                String partText = part.path("text").asText("");
                if (partText.isBlank()) continue;
                if (fallback.isEmpty()) fallback = partText;
                if (!part.path("thought").asBoolean(false)) answer = partText;
            }
            if (!answer.isEmpty()) return answer;
        }
        return fallback;
    }

    private String callOpenAiCompatible(String endpoint, Provider provider, String prompt) throws IOException, InterruptedException {
        var body = json.createObjectNode();
        body.put("model", provider.model());
        body.putArray("messages").addObject().put("role", "user").put("content", prompt);
        body.putObject("response_format").put("type", "json_object");
        var request = request(endpoint, body).header("Authorization", "Bearer " + provider.apiKey()).build();
        return send("Groq", request).path("choices").path(0).path("message").path("content").asText();
    }

    private String callOpenAi(Provider provider, String prompt, byte[] pdf) throws IOException, InterruptedException {
        var body = json.createObjectNode();
        body.put("model", provider.model());
        if (pdf == null) body.put("input", prompt);
        else {
            var message = body.putArray("input").addObject();
            message.put("role", "user");
            var content = message.putArray("content");
            var file = content.addObject();
            file.put("type", "input_file");file.put("filename", "report.pdf");
            file.put("file_data", "data:application/pdf;base64," + Base64.getEncoder().encodeToString(pdf));
            content.addObject().put("type", "input_text").put("text", prompt);
        }
        body.put("store", false);
        var request = request("https://api.openai.com/v1/responses", body)
                .header("Authorization", "Bearer " + provider.apiKey()).build();
        JsonNode response = send("ChatGPT", request);
        if (response.path("output_text").isTextual()) return response.path("output_text").asText();
        for (JsonNode item : response.path("output"))
            for (JsonNode content : item.path("content"))
                if (content.path("text").isTextual()) return content.path("text").asText();
        return "";
    }

    private String callClaude(Provider provider, String prompt, byte[] pdf) throws IOException, InterruptedException {
        var body = json.createObjectNode();
        body.put("model", provider.model());
        body.put("max_tokens", 8192);
        var message = body.putArray("messages").addObject().put("role", "user");
        if (pdf == null) message.put("content", prompt);
        else {
            var content = message.putArray("content");
            var document = content.addObject();document.put("type", "document");
            var source = document.putObject("source");source.put("type", "base64");
            source.put("media_type", "application/pdf");source.put("data", Base64.getEncoder().encodeToString(pdf));
            content.addObject().put("type", "text").put("text", prompt);
        }
        var request = request("https://api.anthropic.com/v1/messages", body)
                .header("x-api-key", provider.apiKey())
                .header("anthropic-version", "2023-06-01").build();
        return send("Claude", request).path("content").path(0).path("text").asText();
    }

    private HttpRequest.Builder request(String uri, JsonNode body) throws IOException {
        return HttpRequest.newBuilder(URI.create(uri)).timeout(Duration.ofMinutes(3))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body), StandardCharsets.UTF_8));
    }

    private JsonNode send(String provider, HttpRequest request) throws IOException, InterruptedException {
        return send(provider,request,3);
    }

    private JsonNode send(String provider, HttpRequest request, int maxAttempts) throws IOException, InterruptedException {
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            var response = http.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            JsonNode parsed;
            try { parsed = json.readTree(response.body()); }
            catch (Exception error) { parsed = json.createObjectNode(); }
            if (response.statusCode() >= 200 && response.statusCode() < 300) return parsed;
            boolean temporary = response.statusCode() == 429 || response.statusCode() == 500
                    || response.statusCode() == 502 || response.statusCode() == 503;
            if (temporary && attempt < maxAttempts) {
                Thread.sleep(2_000L * attempt);
                continue;
            }
            String providerMessage = parsed.path("error").path("message").asText("").replaceAll("\\s+", " ").trim();
            LOG.warn("AI provider {} returned HTTP {}{}", provider, response.statusCode(),
                    providerMessage.isEmpty() ? "" : ": " + providerMessage);
            if (response.statusCode() == 401 || response.statusCode() == 403)
                throw WorkspaceService.error(HttpStatus.CONFLICT, provider + " authentication failed. Check the configured API key.");
            if (response.statusCode() == 404)
                throw WorkspaceService.error(HttpStatus.CONFLICT, provider + " model is unavailable. Check the configured model name.");
            if (response.statusCode() == 429)
                throw WorkspaceService.error(HttpStatus.TOO_MANY_REQUESTS, provider + " rate limit reached. Please try again later.");
            if (response.statusCode() >= 400 && response.statusCode() < 500)
                throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY, provider + " rejected the extraction payload.");
            throw WorkspaceService.error(HttpStatus.BAD_GATEWAY, "The AI provider could not process the request.");
        }
        throw WorkspaceService.error(HttpStatus.BAD_GATEWAY, provider + " is temporarily unavailable");
    }

    List<Map<String, Object>> parseLabels(String raw) {
        try {
            String clean = raw == null ? "" : raw.trim();
            if (clean.startsWith("```")) clean = clean.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "");
            int start = clean.indexOf('{'), end = clean.lastIndexOf('}');
            if (start < 0 || end <= start) throw new IllegalArgumentException("missing JSON object");
            JsonNode root = json.readTree(clean.substring(start, end + 1));
            var labels = new ArrayList<Map<String, Object>>();
            root.fields().forEachRemaining(field -> {
                JsonNode item = field.getValue();
                JsonNode value = item.path("value");
                if (!item.isObject() || value.isMissingNode() || value.isNull()) return;
                int page = item.path("source_page").asInt(0);
                if (page < 1)
                    throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY,
                            "AI returned indicator " + field.getKey() + " without a valid source_page");
                String unit = item.path("unit").asText("").trim();
                String sourceLabel = item.path("source_label").asText("").trim();
                // toString() of a large decimal can be scientific notation, such as 1.5E+12.
                String rawValue = value.isTextual() ? value.asText()
                        : value.isNumber() ? value.decimalValue().toPlainString() : value.toString();
                String displayValue = rawValue;
                if (!unit.isBlank()) displayValue += " " + unit;
                if (!sourceLabel.isBlank()) displayValue += "\nSource label: " + sourceLabel;
                var label = new LinkedHashMap<String, Object>();
                label.put("labelName", field.getKey());
                label.put("labelValue", displayValue);
                label.put("rawValue", rawValue);
                label.put("unit", unit);
                label.put("sourceLabel", sourceLabel);
                label.put("sourcePage", page);
                label.put(ExtractionChecks.PRINTED, item.path("source_value").asText("").trim());
                label.put(ExtractionChecks.PRINTED_UNIT, item.path("source_unit").asText("").trim());
                label.put(ExtractionChecks.COLUMN, item.path("column_header").asText("").trim());
                label.put("confidence", item.path("confidence").isNumber()
                        ? item.path("confidence").decimalValue() : BigDecimal.ZERO);
                labels.add(label);
            });
            return labels;
        } catch (vn.edu.aair.exception.AuthException error) {
            throw error;
        } catch (Exception error) {
            throw WorkspaceService.error(HttpStatus.UNPROCESSABLE_ENTITY, "AI returned JSON in an unexpected format");
        }
    }

    private static String encodePath(String value) {
        return value.replaceAll("[^A-Za-z0-9._-]", "");
    }

    private record Provider(String apiKey, String model) {}
    record PdfContent(String text, boolean searchable, boolean mostlyText, boolean completeText) {}
}
