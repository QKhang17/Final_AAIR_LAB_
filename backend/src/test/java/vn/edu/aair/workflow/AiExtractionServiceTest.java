package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.test.util.ReflectionTestUtils;
import vn.edu.aair.documents.DocumentStorage;
import vn.edu.aair.extraction.AiRateLimiter;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AiExtractionServiceTest {
    @Mock WorkspaceService workspace;
    @Mock DocumentStorage documentStorage;
    @Mock JdbcTemplate db;
    @Mock PlatformTransactionManager transactionManager;
    @Mock AiRateLimiter rateLimiter;

    private final ObjectMapper json = new ObjectMapper();

    private AiExtractionService manualWorker() {
        return new AiExtractionService(workspace, documentStorage, json, db, transactionManager, rateLimiter,
                Runnable::run, "test-key", "test-model", "", "groq", "", "openai", "", "claude");
    }

    @Test
    void manualJobRetriesTransientFailureUntilFourthAttempt() {
        UUID id=UUID.randomUUID();
        var document=Map.<String,Object>of("id", 7L);
        when(db.queryForList(startsWith("SELECT d.*"), eq(3L), eq(7L))).thenReturn(List.of(document));
        when(documentStorage.readDocument(document)).thenThrow(WorkspaceService.error(
                org.springframework.http.HttpStatus.BAD_GATEWAY, "Temporary failure"));
        var worker=manualWorker();
        ReflectionTestUtils.invokeMethod(worker,"processManualJob",Map.of("id",id,"session_id",3L,"document_id",7L,"attempt_count",1));
        verify(db).update(startsWith("UPDATE manual_session_ai_jobs SET status='PENDING'"),eq(id),eq(1));
        ReflectionTestUtils.invokeMethod(worker,"processManualJob",Map.of("id",id,"session_id",3L,"document_id",7L,"attempt_count",4));
        verify(db).update(startsWith("UPDATE manual_session_ai_jobs SET status='FAILED'"),anyString(),eq(id),eq(4));
    }

    @Test
    void extractGeminiTextSkipsThoughtPartsAndReturnsAnswerJson() throws Exception {
        var response = json.readTree("""
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          { "thought": true, "text": "Inspecting page 1 and page 8..." },
                          { "text": "{\\"company_name\\":{\\"value\\":\\"FPT\\",\\"unit\\":\\"text\\",\\"source_page\\":1,\\"source_label\\":\\"FPT\\",\\"confidence\\":1}}" }
                        ]
                      }
                    }
                  ]
                }
                """);

        String text = AiExtractionService.extractGeminiText(response);
        var service = new AiExtractionService(
                workspace, documentStorage, json, db, transactionManager, rateLimiter, Runnable::run,
                "test-key", "gemini-3.5-flash-lite", "", "llama-3.3-70b-versatile", "", "gpt-5", "", "claude-sonnet-4-6");
        var labels = service.parseLabels(text);

        assertEquals(1, labels.size());
        assertEquals("company_name", labels.getFirst().get("labelName"));
        assertEquals("FPT", labels.getFirst().get("rawValue"));
        assertEquals(1, labels.getFirst().get("sourcePage"));
    }

    @Test
    void extractGeminiTextHandlesSingleStandardPart() throws Exception {
        var response = json.readTree("""
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          { "text": "{\\"ok\\": true}", "thoughtSignature": "sig123" }
                        ]
                      }
                    }
                  ]
                }
                """);

        assertEquals("{\"ok\": true}", AiExtractionService.extractGeminiText(response));
    }
}
