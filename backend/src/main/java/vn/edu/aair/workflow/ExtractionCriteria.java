package vn.edu.aair.workflow;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/** Reads indicator names and definitions from the same file used in prompts. */
final class ExtractionCriteria {
    private ExtractionCriteria() {}

    static String read(String path) {
        try {
            if (path != null && !path.isBlank()) return Files.readString(Path.of(path), StandardCharsets.UTF_8);
            try (var stream = new ClassPathResource("criteria/financial-report-bilingual.md").getInputStream()) {
                return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
            }
        } catch (IOException error) {
            throw WorkspaceService.error(HttpStatus.INTERNAL_SERVER_ERROR, "Could not load extraction criteria");
        }
    }

    static String normalize(String value) {
        String plain = Normalizer.normalize(value == null ? "" : value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").replace('đ','d').replace('Đ','D').toLowerCase(Locale.ROOT);
        return plain.replaceAll("[^a-z0-9]+", "_").replaceAll("^_+|_+$", "");
    }

    static Map<String,String> aliases(String criteria) {
        var aliases = new LinkedHashMap<String,String>();
        for (String line : criteria.split("\\R")) {
            if (!line.strip().startsWith("| `")) continue;
            String[] columns = line.split("\\|", -1);
            if (columns.length < 6) continue;
            String key = columns[1].strip().replace("`", "");
            if (!key.matches("[a-z0-9_]+")) continue;
            for (int i = 1; i <= 5; i++) {
                String alias = normalize(columns[i].replace("`", ""));
                if (!alias.isBlank()) aliases.putIfAbsent(alias, key.toUpperCase(Locale.ROOT));
            }
        }
        return aliases;
    }
}
