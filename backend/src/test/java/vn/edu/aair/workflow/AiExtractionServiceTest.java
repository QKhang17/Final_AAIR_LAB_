package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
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
import java.nio.file.Files;
import java.nio.file.Path;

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
    void mixedScannedReportRequiresPdfAttachment() throws Exception {
        try(var document=new org.apache.pdfbox.pdmodel.PDDocument()) {
            var cover=new org.apache.pdfbox.pdmodel.PDPage();document.addPage(cover);
            try(var stream=new org.apache.pdfbox.pdmodel.PDPageContentStream(document,cover)) {
                stream.beginText();
                stream.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(
                        org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA),12);
                stream.newLineAtOffset(30,700);stream.showText("Financial report ".repeat(10));stream.endText();
            }
            document.addPage(new org.apache.pdfbox.pdmodel.PDPage());
            document.addPage(new org.apache.pdfbox.pdmodel.PDPage());
            var bytes=new java.io.ByteArrayOutputStream();document.save(bytes);
            var content=manualWorker().extractPdfText(bytes.toByteArray());
            assertTrue(content.searchable());assertFalse(content.completeText());
        }
    }

    private static byte[] reportWithLastPageImage(int width, int height) throws Exception {
        try(var document=new org.apache.pdfbox.pdmodel.PDDocument()) {
            for(int number=1;number<=10;number++) {
                var page=new org.apache.pdfbox.pdmodel.PDPage();document.addPage(page);
                try(var stream=new org.apache.pdfbox.pdmodel.PDPageContentStream(document,page)) {
                    if(number==10) {
                        var image=org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory.createFromImage(document,
                                new java.awt.image.BufferedImage(width,height,java.awt.image.BufferedImage.TYPE_BYTE_GRAY));
                        stream.drawImage(image,0,0,300,300);
                        continue;
                    }
                    stream.beginText();
                    stream.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(
                            org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA),8);
                    stream.newLineAtOffset(30,700);stream.showText("Financial report ".repeat(10));stream.endText();
                }
            }
            var bytes=new java.io.ByteArrayOutputStream();document.save(bytes);
            return bytes.toByteArray();
        }
    }

    @Test
    void scannedPagesAreEnlargedAsTwoOverlappingHalves() throws Exception {
        var pictures=AiExtractionService.pagePictures(reportWithLastPageImage(900,900),List.of(2,10,99));
        assertEquals(List.of("2 top half","2 bottom half","10 top half","10 bottom half"),
                pictures.stream().map(picture->picture.page()+" "+picture.part()).toList());
        var image=javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(pictures.getFirst().jpeg()));
        assertEquals(1700,image.getWidth(),2);assertEquals(1210,image.getHeight(),2);
    }

    @Test
    void oneScannedPageRequiresPdfAttachmentButALogoDoesNot() throws Exception {
        var scanned=manualWorker().extractPdfText(reportWithLastPageImage(1000,1400));
        assertTrue(scanned.mostlyText());assertFalse(scanned.completeText());
        assertTrue(manualWorker().extractPdfText(reportWithLastPageImage(200,100)).completeText());
    }

    @Test
    void hiddenTextWithoutVietnameseDiacriticsIsNotTrusted() {
        assertTrue(AiExtractionService.hasCorruptText("CONG TY CP BAO BI - BAO CAO TAI CHINH - Doanh thu thuan"));
        assertFalse(AiExtractionService.hasCorruptText("CÔNG TY CỔ PHẦN BAO BÌ - BÁO CÁO TÀI CHÍNH - Doanh thu thuần"));
        assertFalse(AiExtractionService.hasCorruptText("Consolidated financial statements. Net revenue and total assets."));
    }

    @Test
    void groqRejectsMixedScansInsteadOfSkippingScannedPages() throws Exception {
        byte[] pdf;
        try(var document=new org.apache.pdfbox.pdmodel.PDDocument()) {
            var cover=new org.apache.pdfbox.pdmodel.PDPage();document.addPage(cover);
            try(var stream=new org.apache.pdfbox.pdmodel.PDPageContentStream(document,cover)) {
                stream.beginText();
                stream.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(
                        org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA),8);
                stream.newLineAtOffset(30,700);stream.showText("Financial report ".repeat(10));stream.endText();
            }
            document.addPage(new org.apache.pdfbox.pdmodel.PDPage());
            var bytes=new java.io.ByteArrayOutputStream();document.save(bytes);pdf=bytes.toByteArray();
        }
        var service=new AiExtractionService(workspace,documentStorage,json,db,transactionManager,rateLimiter,
                Runnable::run,"","gemini","test-key","groq","","openai","","claude");
        var document=Map.<String,Object>of("id",7L);
        when(workspace.actor()).thenReturn(new WorkspaceService.Actor(1L,"labeler","AI_LABELER"));
        when(workspace.task(5L)).thenReturn(Map.of("task_type","AI","status","PENDING","document_id",7L));
        when(workspace.prompts()).thenReturn(List.of());
        when(workspace.document(7L)).thenReturn(document);
        when(rateLimiter.tryAcquire(1L)).thenReturn(true);
        when(documentStorage.readDocument(document)).thenReturn(pdf);
        var error=assertThrows(vn.edu.aair.exception.AuthException.class,()->service.run(5L,"Groq",null));
        assertTrue(error.getMessage().startsWith("Groq cannot process scanned PDFs"));
    }

    @Test
    void invalidAiResponseIsNotRetriedAndDiagnosticsAreSafe() {
        var service=manualWorker();
        var error=assertThrows(vn.edu.aair.exception.AuthException.class,()->service.parseLabels("invalid response"));
        assertEquals(org.springframework.http.HttpStatus.UNPROCESSABLE_ENTITY,error.getStatus());
        assertEquals("AI returned an invalid JSON response.",AiExtractionService.manualFailureMessage(error));
        assertEquals("AI extraction failed. Check the server log before retrying.",
                AiExtractionService.manualFailureMessage(new Exception("private details")));
        var invalidPage=assertThrows(vn.edu.aair.exception.AuthException.class,
                ()->service.parseLabels("{\"private\":{\"value\":1}}"));
        assertEquals("AI returned an indicator without a valid source page.",AiExtractionService.manualFailureMessage(invalidPage));
    }

    @Test
    void bilingualNamesAndPromptUseTheCurrentCriteriaFile(@TempDir Path directory) throws Exception {
        Path criteria = directory.resolve("criteria.md");
        Files.writeString(criteria, "| `company_name` | Tên công ty | Company name | Tên pháp lý | Legal name |\n");
        var service = manualWorker();
        ReflectionTestUtils.setField(service, "criteriaFile", criteria.toString());
        assertEquals("Company name / Tên công ty", service.indicatorNames().get("company_name"));
        String prompt = ReflectionTestUtils.invokeMethod(service, "withCriteria", "Report {{REPORT_TEXT}}", "sample");
        assertTrue(prompt.contains("Legal name"));
        Files.writeString(criteria, "| `company_name` | Tên mới | Company name | Định nghĩa mới | Updated definition |\n");
        String updated = ReflectionTestUtils.invokeMethod(service, "withCriteria", prompt, "sample");
        assertTrue(updated.contains("Updated definition"));
        assertFalse(updated.contains("Legal name"));
        assertEquals("Company name / Tên mới", service.indicatorNames().get("company_name"));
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
