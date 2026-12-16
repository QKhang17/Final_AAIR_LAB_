package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import vn.edu.aair.documents.DocumentStorage;
import vn.edu.aair.extraction.AiRateLimiter;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
class AiExtractionServiceTest {
    @Mock WorkspaceService workspace;
    @Mock DocumentStorage documentStorage;
    @Mock JdbcTemplate db;
    @Mock PlatformTransactionManager transactionManager;
    @Mock AiRateLimiter rateLimiter;

    private final ObjectMapper json = new ObjectMapper();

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
