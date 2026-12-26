package vn.edu.aair.workflow;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SessionExportTest {
    private static final LocalDateTime TIME = LocalDateTime.of(2025, 5, 6, 7, 8);

    private static SessionExport.Value value(String label, String value) {
        return new SessionExport.Value(label, value, 3, "reviewer", TIME);
    }

    @Test
    void readsUnambiguousAmountsAsNumbersAndKeepsEverythingElse() {
        assertEquals(new BigDecimal("9150383762"), SessionExport.cell("GROSS_PROFIT", "9.150.383.762"));
        assertEquals(new BigDecimal("9150383762"), SessionExport.cell("GROSS_PROFIT", "9,150,383,762 VND\nSource label: Lợi nhuận gộp"));
        assertEquals(new BigDecimal("-1234"), SessionExport.cell("CFO", "(1.234) đồng"));
        assertEquals(new BigDecimal("-5"), SessionExport.cell("CFO", "-5"));
        assertEquals(new BigDecimal("0.125"), SessionExport.cell("CFO", "0.125"));
        // A scaled amount is never converted silently.
        assertEquals("5 triệu VND", SessionExport.cell("REVENUE", "5 triệu VND"));
        assertEquals("1.234,5", SessionExport.cell("REVENUE", "1.234,5"));
        assertEquals("1.234,567", SessionExport.cell("REVENUE", "1.234,567"));
        assertEquals("0123", SessionExport.cell("TICKER", "0123 text"));
        assertEquals("", SessionExport.cell("REVENUE", null));
    }

    @Test
    void csvHasOneRowPerDocumentInTheOrderOfTheCriteria() {
        var export = new SessionExport(List.of(
                new SessionExport.DocumentResult("Báo cáo \"A\"", "a.pdf", true, List.of(
                        value("Extra", "=1+1"), value("REVENUE", "1.000"), value("Tên công ty", "Công ty A"))),
                new SessionExport.DocumentResult("B", "b.pdf", false, List.of())),
                ExtractionCriteria.read(""), true);
        String[] lines = new String(export.csv(), StandardCharsets.UTF_8).split("\r\n");
        assertEquals(3, lines.length);
        assertTrue(lines[0].startsWith("\uFEFF\"Tài liệu\",\"Tên file\",\"Trạng thái\",\"Tên công ty\",\"Mã chứng khoán\""));
        assertTrue(lines[0].endsWith("\"Extra\""));
        assertTrue(lines[1].startsWith("\"Báo cáo \"\"A\"\"\",\"a.pdf\",\"Đã duyệt\",\"Công ty A\",\"\",\"\",\"\",\"\",1000,"));
        assertTrue(lines[1].endsWith("\"'=1+1\""), "Formula text must not be executed");
        assertTrue(lines[2].startsWith("\"B\",\"b.pdf\",\"Chưa duyệt\",\"\""));
    }
}
