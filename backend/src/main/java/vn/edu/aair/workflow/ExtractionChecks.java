package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;

/**
 * Checks amounts returned by the model against what it says is printed in the report.
 * Doubtful values keep a low confidence so that a person reviews them first.
 */
final class ExtractionChecks {
    private static final Logger LOG = LoggerFactory.getLogger(ExtractionChecks.class);
    static final String PRINTED = "printedValue", PRINTED_UNIT = "printedUnit", COLUMN = "printedColumn";
    static final String PROMPT = """


            ## Verification fields / Trường kiểm chứng

            For every indicator that is an amount, also return these properties:
            - "source_value": the amount copied character by character from the report, with every zero, separator and parenthesis. Do not convert it.
            - "source_unit": the unit stated for that table: "VND", "THOUSAND", "MILLION" or "BILLION".
            - "column_header": the header of the column that holds source_value, copied from the report.
            Read the column header before choosing an amount. The current period is "Năm nay", "Kỳ này", "Số cuối năm", "Số cuối kỳ"
            or the latest date. Never use "Năm trước", "Kỳ trước", "Số đầu năm", "Số đầu kỳ" or an earlier date. The columns can be in either order.
            Do not use the "Mã số" (code) or "Thuyết minh" (note) columns as amounts.
            source_page is the position of the page in the PDF, not the page number printed on it.
            """;
    private static final int SECOND_READING_PAGES = 8;
    private static final Map<String, BigDecimal> UNITS = Map.of("VND", BigDecimal.ONE, "THOUSAND", BigDecimal.valueOf(1_000),
            "MILLION", BigDecimal.valueOf(1_000_000), "BILLION", BigDecimal.valueOf(1_000_000_000));
    private static final Pattern AMOUNT = Pattern.compile("[(\\-−–]?\\s*\\d+(?:[.,\\s\\u00a0]\\d+)*\\s*\\)?");
    private static final Pattern PAGE_AMOUNT = Pattern.compile("(?<![\\d.,])\\d{1,3}(?:([., \\u00a0])\\d{3})(?:\\1\\d{3})*(?![\\d]|[.,]\\d)|(?<![\\d.,])\\d{5,}(?![\\d]|[.,]\\d)");
    private static final Pattern PAGE = Pattern.compile("(?m)^=== PAGE (\\d+) ===$");
    private static final Pattern PRIOR_COLUMN = Pattern.compile("(?:nam|ky|quy)_truoc|so_dau|dau_(?:nam|ky|quy)|prior|previous|last_year|opening|beginning");
    private static final Pattern YEAR = Pattern.compile("(?<!\\d)(?:19|20)\\d\\d(?!\\d)");
    private static final List<Total> TOTALS = List.of(
            new Total("gross_profit", List.of("revenue"), List.of("cost_of_goods_sold")),
            new Total("total_assets", List.of("current_assets", "non_current_assets"), List.of()),
            new Total("total_assets", List.of("total_liabilities", "equity"), List.of()),
            new Total("total_liabilities", List.of("current_liabilities", "long_term_liabilities"), List.of()),
            new Total("net_cash_flow", List.of("cfo", "cfi", "cff"), List.of()));

    private ExtractionChecks() {}

    static List<Map<String, Object>> apply(List<Map<String, Object>> labels, String reportText) {
        var pages = amountsByPage(reportText);
        String reportYear = labels.stream().filter(label -> "report_year".equals(label.get("labelName")))
                .map(label -> String.valueOf(label.get("rawValue")).trim()).findFirst().orElse("");
        var amounts = new HashMap<String, BigDecimal>();
        for (var label : labels) {
            String printed = String.valueOf(label.remove(PRINTED)), unit = String.valueOf(label.remove(PRINTED_UNIT));
            String column = String.valueOf(label.remove(COLUMN)), name = String.valueOf(label.get("labelName"));
            BigDecimal value = amount(String.valueOf(label.get("rawValue")));
            if (value == null || name.startsWith("report_")) continue;
            BigDecimal copied = amount(printed), factor = UNITS.get(unit.toUpperCase(java.util.Locale.ROOT));
            if (copied != null && factor != null && copied.multiply(factor).compareTo(value) != 0) {
                // The copied digits are more reliable than the model's own multiplication.
                BigDecimal corrected = copied.multiply(factor);
                boolean scaleOnly = corrected.signum() == value.signum()
                        && corrected.stripTrailingZeros().unscaledValue().equals(value.stripTrailingZeros().unscaledValue());
                doubt(label, scaleOnly ? "0.6" : "0.4", "does not equal the printed amount");
                if (scaleOnly) { value = corrected; replaceValue(label, corrected.stripTrailingZeros().toPlainString()); }
            }
            if (isPrior(column, reportYear)) doubt(label, "0.3", "was read from a previous period column");
            checkPage(label, copied == null ? value : copied, pages);
            amounts.put(name, value);
        }
        for (var total : TOTALS) {
            if (total.holds(amounts)) continue;
            for (var label : labels) if (total.names().contains(String.valueOf(label.get("labelName")))) doubt(label, "0.6", "breaks the total " + total.name());
        }
        return labels;
    }

    /** Amounts worth reading twice, from a limited number of pages. */
    static List<Map<String, Object>> scannedAmounts(List<Map<String, Object>> labels) {
        var amounts = labels.stream().filter(label -> label.get("sourcePage") instanceof Integer
                && !String.valueOf(label.get("labelName")).startsWith("report_")
                && amount(String.valueOf(label.get("rawValue"))) instanceof BigDecimal value
                && value.abs().compareTo(BigDecimal.valueOf(1_000)) >= 0).toList();
        var pages = amounts.stream().map(label -> (Integer) label.get("sourcePage")).distinct().sorted().limit(SECOND_READING_PAGES).toList();
        return amounts.stream().filter(label -> pages.contains((Integer) label.get("sourcePage"))).toList();
    }

    static String secondReadingPrompt(List<Map<String, Object>> labels) {
        var prompt = new StringBuilder("""
                These pictures are enlarged scanned pages of a Vietnamese financial report.
                For every key below, find its row on the given page and copy the amount in the current-period column
                ("Năm nay", "Kỳ này", "Số cuối năm", "Số cuối kỳ" or the latest date), digit by digit, with its separators and parentheses.
                Do not calculate, convert, round or correct anything. Use null when the row or a digit cannot be read.
                Return one JSON object: {"key": {"value": "printed amount", "column_header": "printed header"}}

                """);
        for (var label : labels) prompt.append("- ").append(label.get("labelName")).append(": page ").append(label.get("sourcePage"))
                .append(", row \"").append(String.valueOf(label.get("sourceLabel")).replaceAll("[\"\\s]+", " ").trim()).append("\"\n");
        return prompt.toString();
    }

    /** The enlarged reading wins, but a value that was read in two ways must be reviewed by a person. */
    static void applySecondReading(List<Map<String, Object>> labels, JsonNode answer) {
        for (var label : labels) {
            JsonNode item = answer.path(String.valueOf(label.get("labelName")));
            String text = item.path("value").asText("").trim(), column = item.path("column_header").asText("");
            BigDecimal second = item.path("value").isTextual() ? amount(text) : null;
            if (second == null || second.signum() == 0 || isPrior(column, "")) continue;
            BigDecimal value = amount(String.valueOf(label.get("rawValue"))), copied = amount(String.valueOf(label.get(PRINTED)));
            BigDecimal factor = UNITS.get(String.valueOf(label.get(PRINTED_UNIT)).toUpperCase(java.util.Locale.ROOT));
            if (factor == null) {
                // Without a stated unit the two readings can only be compared when nothing was converted.
                if (copied != null && copied.abs().compareTo(value.abs()) != 0) continue;
                factor = BigDecimal.ONE;
            }
            BigDecimal corrected = second.abs().multiply(factor);
            if (corrected.compareTo(value.abs()) == 0) continue;
            // Keep the sign that the criteria ask for, such as a cost stored as a positive number.
            boolean sameSign = copied == null || copied.signum() == value.signum();
            if (sameSign ? second.signum() < 0 : value.signum() < 0) corrected = corrected.negate();
            replaceValue(label, corrected.stripTrailingZeros().toPlainString());
            label.put(PRINTED, text);
            if (!column.isBlank()) label.put(COLUMN, column);
            doubt(label, "0.5", "was read differently from the enlarged page");
        }
    }

    private static void replaceValue(Map<String, Object> label, String corrected) {
        String old = String.valueOf(label.get("rawValue")), shown = String.valueOf(label.get("labelValue"));
        label.put("rawValue", corrected);
        if (shown.startsWith(old)) label.put("labelValue", corrected + shown.substring(old.length()));
    }

    private static void doubt(Map<String, Object> label, String limit, String reason) {
        LOG.info("Extracted indicator {} {}", label.get("labelName"), reason);
        var maximum = new BigDecimal(limit);
        if (!(label.get("confidence") instanceof BigDecimal current) || current.compareTo(maximum) > 0) label.put("confidence", maximum);
    }

    static boolean isPrior(String column, String reportYear) {
        String plain = ExtractionCriteria.normalize(column);
        if (PRIOR_COLUMN.matcher(plain).find()) return true;
        var years = YEAR.matcher(column).results().map(java.util.regex.MatchResult::group).toList();
        if (years.isEmpty() || !reportYear.matches("(?:19|20)\\d\\d")) return false;
        String latest = years.stream().max(String::compareTo).orElseThrow();
        return latest.compareTo(reportYear) < 0
                || latest.equals(reportYear) && years.size() == 1 && plain.matches("(?:.*_)?0?1_0?1_" + reportYear + "(?:_.*)?");
    }

    /** Moves a wrong source_page to the nearest page that really prints the amount. */
    private static void checkPage(Map<String, Object> label, BigDecimal printed, Map<Integer, Set<String>> pages) {
        String digits = printed.abs().stripTrailingZeros().toPlainString().replaceAll("\\D", "");
        if (digits.length() < 5 || !(label.get("sourcePage") instanceof Integer page)) return;
        var own = pages.get(page);
        if (own != null && own.contains(digits)) return;
        var nearest = pages.entrySet().stream().filter(entry -> entry.getValue().contains(digits)).map(Map.Entry::getKey)
                .min(java.util.Comparator.comparingInt(other -> Math.abs(other - page)));
        if (nearest.isPresent()) {
            // The claimed page may be a scan that does hold the amount.
            if (own != null && !own.isEmpty()) label.put("sourcePage", nearest.get());
        } else if (own != null && own.size() >= 5) doubt(label, "0.4", "is not printed on its source page");
    }

    private static Map<Integer, Set<String>> amountsByPage(String text) {
        var pages = new TreeMap<Integer, Set<String>>();
        var starts = new ArrayList<int[]>();
        var marker = PAGE.matcher(text == null ? "" : text);
        while (marker.find()) starts.add(new int[]{Integer.parseInt(marker.group(1)), marker.start(), marker.end()});
        for (int i = 0; i < starts.size(); i++) {
            var found = new HashSet<String>();
            var amount = PAGE_AMOUNT.matcher(text.substring(starts.get(i)[2], i + 1 < starts.size() ? starts.get(i + 1)[1] : text.length()));
            while (amount.find()) found.add(new BigDecimal(amount.group().replaceAll("\\D", "")).stripTrailingZeros().toPlainString());
            pages.put(starts.get(i)[0], found);
        }
        return pages;
    }

    /** Vietnamese and English grouping; a last group that is not three digits is a decimal part. */
    static BigDecimal amount(String text) {
        String value = text == null ? "" : text.trim().replaceAll("(?iu)\\s*(?:VND|đồng|đ|₫)$", "");
        if (!AMOUNT.matcher(value).matches()) return null;
        boolean negative = value.matches("^[(\\-−–].*");
        String[] groups = value.replaceAll("[()\\-−–]", "").trim().split("[.,\\s\\u00a0]+");
        var digits = new StringBuilder(groups[0]);
        for (int i = 1; i < groups.length; i++) {
            if (groups[i].length() == 3 && groups[0].length() <= 3) digits.append(groups[i]);
            else if (i == groups.length - 1 && groups[i].length() != 3) digits.append('.').append(groups[i]);
            else return null;
        }
        var result = new BigDecimal(digits.toString());
        return negative ? result.negate() : result;
    }

    private record Total(String name, List<String> plus, List<String> minus) {
        Set<String> names() { var names = new HashSet<>(plus); names.addAll(minus); names.add(name); return names; }

        boolean holds(Map<String, BigDecimal> amounts) {
            if (!amounts.keySet().containsAll(names())) return true;
            BigDecimal sum = BigDecimal.ZERO, total = amounts.get(name);
            for (String key : plus) sum = sum.add(amounts.get(key));
            for (String key : minus) sum = sum.subtract(amounts.get(key).abs());
            return sum.subtract(total).abs().compareTo(total.abs().multiply(new BigDecimal("0.00001")).add(BigDecimal.TEN)) <= 0;
        }
    }
}
