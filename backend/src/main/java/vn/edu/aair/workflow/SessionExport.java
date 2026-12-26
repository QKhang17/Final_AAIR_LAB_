package vn.edu.aair.workflow;

import org.dhatim.fastexcel.Workbook;
import org.dhatim.fastexcel.Worksheet;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/** Turns the approved results of one session into an Excel workbook or a CSV file. */
final class SessionExport {
    /** One approved indicator as it is stored. */
    record Value(String label, String value, Integer page, String approvedBy, LocalDateTime approvedAt) {}
    /** One document of the session; values is empty while the document is not approved. */
    record DocumentResult(String title, String fileName, boolean approved, List<Value> values) {}
    private record Indicator(String key, String vietnamese, String english) {}

    private static final Set<String> TEXT_KEYS = Set.of("COMPANY_NAME", "TICKER", "INDUSTRY", "REPORT_PERIOD");
    private static final Pattern CURRENCY = Pattern.compile("(?iu)\\s*(vnd|vnđ|đồng|đ)\\.?$");
    private static final Pattern UNIT_TEXT = Pattern.compile("(?i)\\s+text$");
    private static final Pattern GROUPED = Pattern.compile("\\d{1,3}(?:(?:\\.\\d{3})+|(?:,\\d{3})+)");
    private static final Pattern PLAIN = Pattern.compile("\\d+(?:\\.\\d+)?");
    /** Excel keeps 15 significant digits, so a longer number is written as text. */
    private static final int EXCEL_DIGITS = 15;
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final List<DocumentResult> documents;
    private final Map<String, Indicator> columns;
    private final Map<String, String> aliases;
    private final boolean vietnamese;

    SessionExport(List<DocumentResult> documents, String criteria, boolean vietnamese) {
        this.documents = documents;
        this.aliases = ExtractionCriteria.aliases(criteria);
        this.vietnamese = vietnamese;
        this.columns = indicators(criteria);
        for (var document : documents)
            for (var value : document.values())
                columns.computeIfAbsent(key(value.label()), key -> new Indicator(key, value.label(), value.label()));
    }

    /** The indicators in the order of the criteria table, which is also the order of the exported columns. */
    private static Map<String, Indicator> indicators(String criteria) {
        var result = new LinkedHashMap<String, Indicator>();
        for (String line : criteria.split("\\R")) {
            if (!line.strip().startsWith("| `")) continue;
            String[] cells = line.split("\\|", -1);
            if (cells.length < 6) continue;
            String key = cells[1].strip().replace("`", "").toUpperCase(java.util.Locale.ROOT);
            result.put(key, new Indicator(key, cells[2].strip(), cells[3].strip()));
        }
        return result;
    }

    private String key(String label) {
        String normalized = ExtractionCriteria.normalize(label);
        return aliases.getOrDefault(normalized, normalized.toUpperCase(java.util.Locale.ROOT));
    }

    private String text(String vi, String en) {
        return vietnamese ? vi : en;
    }

    private String name(Indicator indicator) {
        return vietnamese ? indicator.vietnamese() : indicator.english();
    }

    /** Returns a BigDecimal for an unambiguous amount and the stored text in every other case. */
    static Object cell(String key, String stored) {
        if (stored == null) return "";
        int source = stored.indexOf("\nSource label:");
        String value = UNIT_TEXT.matcher((source < 0 ? stored : stored.substring(0, source)).trim()).replaceFirst("");
        if (TEXT_KEYS.contains(key)) return value;
        String amount = CURRENCY.matcher(value).replaceFirst("").trim();
        boolean negative = false;
        if (amount.startsWith("(") && amount.endsWith(")")) {
            negative = true;
            amount = amount.substring(1, amount.length() - 1).trim();
        } else if (amount.startsWith("-") || amount.startsWith("−")) {
            negative = true;
            amount = amount.substring(1).trim();
        }
        if (GROUPED.matcher(amount).matches() && !amount.startsWith("0")) amount = amount.replaceAll("[.,]", "");
        else if (!PLAIN.matcher(amount).matches()) return value;
        var number = new BigDecimal(amount);
        return negative ? number.negate() : number;
    }

    private List<String> summaryHeader() {
        var header = new ArrayList<>(List.of(text("Tài liệu", "Document"), text("Tên file", "File name"),
                text("Trạng thái", "Status")));
        columns.values().forEach(indicator -> header.add(name(indicator)));
        return header;
    }

    private List<Object> summaryRow(DocumentResult document) {
        var values = new LinkedHashMap<String, Object>();
        for (var value : document.values()) {
            String key = key(value.label());
            values.put(key, cell(key, value.value()));
        }
        var row = new ArrayList<Object>(List.of(document.title(), document.fileName(),
                document.approved() ? text("Đã duyệt", "Approved") : text("Chưa duyệt", "Not approved")));
        columns.keySet().forEach(key -> row.add(values.getOrDefault(key, "")));
        return row;
    }

    byte[] csv() {
        var out = new StringBuilder("\uFEFF");
        appendCsv(out, summaryHeader());
        documents.forEach(document -> appendCsv(out, summaryRow(document)));
        return out.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void appendCsv(StringBuilder out, List<?> row) {
        for (int i = 0; i < row.size(); i++) {
            if (i > 0) out.append(',');
            Object value = row.get(i);
            if (value instanceof BigDecimal number) {
                out.append(number.toPlainString());
                continue;
            }
            String text = String.valueOf(value);
            // A leading formula character would be executed when the file is opened in a spreadsheet.
            if (!text.isEmpty() && "=+-@\t\r".indexOf(text.charAt(0)) >= 0) text = "'" + text;
            out.append('"').append(text.replace("\"", "\"\"")).append('"');
        }
        out.append("\r\n");
    }

    byte[] workbook() {
        var out = new ByteArrayOutputStream();
        try (var workbook = new Workbook(out, "AAIR", "1.0")) {
            Worksheet summary = workbook.newWorksheet(text("Tổng hợp", "Summary"));
            var header = summaryHeader();
            header(summary, header);
            for (int c = 0; c < header.size(); c++) summary.width(c, c < 2 ? 32 : 22);
            int r = 1;
            for (var document : documents) {
                var row = summaryRow(document);
                for (int c = 0; c < row.size(); c++) write(summary, r, c, row.get(c));
                r++;
            }

            Worksheet detail = workbook.newWorksheet(text("Chi tiết", "Details"));
            header(detail, List.of(text("Tài liệu", "Document"), text("Chỉ tiêu", "Indicator"), text("Giá trị", "Value"),
                    text("Trang nguồn", "Source page"), text("Người duyệt", "Approved by"), text("Thời điểm duyệt", "Approved at")));
            int[] widths = {32, 42, 26, 14, 22, 20};
            for (int c = 0; c < widths.length; c++) detail.width(c, widths[c]);
            var order = new ArrayList<>(columns.keySet());
            r = 1;
            for (var document : documents) {
                var values = document.values().stream()
                        .sorted(java.util.Comparator.comparingInt(value -> order.indexOf(key(value.label())))).toList();
                for (var value : values) {
                    String key = key(value.label());
                    write(detail, r, 0, document.title());
                    write(detail, r, 1, name(columns.get(key)));
                    write(detail, r, 2, cell(key, value.value()));
                    if (value.page() != null) detail.value(r, 3, value.page());
                    write(detail, r, 4, value.approvedBy() == null ? "" : value.approvedBy());
                    write(detail, r, 5, value.approvedAt() == null ? "" : value.approvedAt().format(TIME));
                    r++;
                }
            }
        } catch (IOException error) {
            throw new java.io.UncheckedIOException(error);
        }
        return out.toByteArray();
    }

    private static void header(Worksheet sheet, List<String> titles) {
        for (int c = 0; c < titles.size(); c++) sheet.value(0, c, titles.get(c));
        sheet.range(0, 0, 0, titles.size() - 1).style().bold().wrapText(true).verticalAlignment("center").set();
        sheet.freezePane(1, 1);
    }

    private static void write(Worksheet sheet, int row, int column, Object value) {
        if (value instanceof BigDecimal number && number.precision() <= EXCEL_DIGITS) {
            sheet.value(row, column, number);
            // A year must not be shown with a thousands separator.
            boolean year = number.scale() <= 0 && number.precision() == 4 && number.signum() > 0;
            sheet.style(row, column).format(year ? "0" : number.scale() > 0 ? "#,##0.####" : "#,##0").set();
        } else if (value instanceof BigDecimal number) {
            sheet.value(row, column, number.toPlainString());
        } else if (!String.valueOf(value).isEmpty()) {
            sheet.value(row, column, String.valueOf(value));
        }
    }
}
