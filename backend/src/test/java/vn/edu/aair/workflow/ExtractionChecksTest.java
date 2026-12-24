package vn.edu.aair.workflow;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ExtractionChecksTest {
    private static Map<String, Object> label(String name, String value, String printed, String unit, String column, int page) {
        var label = new LinkedHashMap<String, Object>();
        label.put("labelName", name);label.put("rawValue", value);label.put("labelValue", value + " VND");label.put("sourcePage", page);
        label.put("confidence", new BigDecimal("0.99"));
        label.put(ExtractionChecks.PRINTED, printed);label.put(ExtractionChecks.PRINTED_UNIT, unit);label.put(ExtractionChecks.COLUMN, column);
        return label;
    }

    private static List<Map<String, Object>> check(String text, Map<String, Object>... labels) {
        return ExtractionChecks.apply(new ArrayList<>(List.of(labels)), text);
    }

    @Test
    void amountsCompareAcrossSeparatorsSignsAndUnits() {
        for (String text : List.of("1.234.567", "1,234,567", "1 234 567", "1234567", "1.234.567 đồng"))
            assertEquals(new BigDecimal("1234567"), ExtractionChecks.amount(text), text);
        assertEquals(new BigDecimal("-1234567"), ExtractionChecks.amount("(1.234.567)"));
        assertEquals(new BigDecimal("1234.5"), ExtractionChecks.amount("1.234,5"));
        assertNull(ExtractionChecks.amount("Q1"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void missingZerosAreRestoredFromThePrintedAmountAndUnit() {
        var row = check("", label("revenue", "123400000", "1.234", "MILLION", "Năm nay", 1)).getFirst();
        assertEquals("1234000000", row.get("rawValue"));assertEquals("1234000000 VND", row.get("labelValue"));
        assertEquals(new BigDecimal("0.6"), row.get("confidence"));
        assertFalse(row.containsKey(ExtractionChecks.PRINTED));
        var different = check("", label("revenue", "1235000000", "1.234", "MILLION", "Năm nay", 1)).getFirst();
        assertEquals("1235000000", different.get("rawValue"));assertEquals(new BigDecimal("0.4"), different.get("confidence"));
    }

    @Test
    void previousPeriodColumnsAreRecognized() {
        for (String column : List.of("Năm trước", "Số đầu năm", "01/01/2024", "31/12/2023", "Prior year")) assertTrue(ExtractionChecks.isPrior(column, "2024"), column);
        for (String column : List.of("Năm nay", "Số cuối năm", "31/12/2024", "2024", "", "Từ 01/01/2024 đến 31/12/2024")) assertFalse(ExtractionChecks.isPrior(column, "2024"), column);
    }

    @Test
    @SuppressWarnings("unchecked")
    void wrongPagesAreCorrectedAndUnprintedAmountsAreDoubted() {
        String text = "\n\n=== PAGE 1 ===\n11.111.111 22.222.222 33.333.333 44.444.444 55.555.555\n\n=== PAGE 2 ===\nDoanh thu 01 1.234.567.000 987.654.321\n";
        var rows = check(text, label("revenue", "1234567000", "1.234.567.000", "VND", "Năm nay", 1),
                label("cfo", "777777777", "777.777.777", "VND", "Năm nay", 1), label("cfi", "987654321", "987.654.321", "VND", "Năm nay", 2));
        assertEquals(2, rows.get(0).get("sourcePage"));assertEquals(new BigDecimal("0.99"), rows.get(0).get("confidence"));
        assertEquals(new BigDecimal("0.4"), rows.get(1).get("confidence"));
        assertEquals(new BigDecimal("0.99"), rows.get(2).get("confidence"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void totalsThatDoNotAddUpLowerConfidence() {
        var rows = check("", label("total_assets", "300000", "", "", "", 1), label("current_assets", "100000", "", "", "", 1),
                label("non_current_assets", "20000", "", "", "", 1), label("cash", "5000", "", "", "", 1));
        assertEquals(new BigDecimal("0.6"), rows.get(2).get("confidence"));assertEquals(new BigDecimal("0.99"), rows.get(3).get("confidence"));
    }
}
