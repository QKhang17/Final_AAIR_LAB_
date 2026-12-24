package vn.edu.aair.history;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ManualResultHistoryExporterTest {
    @TempDir Path temp;

    @Test void exportsDistinctRevisionsAndRetriesSafely() throws Exception {
        var db=mock(JdbcTemplate.class);
        when(db.queryForList(anyString())).thenReturn(List.of(
                Map.of("audit_id",11L,"task_id",3L,"payload","{\"value\":1}"),
                Map.of("audit_id",12L,"task_id",3L,"payload","{\"value\":2}")));
        var exporter=new ManualResultHistoryExporter(db,temp.toString());
        exporter.exportPending();exporter.exportPending();
        assertEquals("{\"value\":1}",Files.readString(temp.resolve("manual-task-3-11.json")));
        assertEquals("{\"value\":2}",Files.readString(temp.resolve("manual-task-3-12.json")));
        verify(db,times(2)).update("DELETE FROM manual_result_history_outbox WHERE audit_id=?",11L);
    }

    @Test void keepsPendingSnapshotWhenWritingFails() throws Exception {
        var db=mock(JdbcTemplate.class);
        var file=Files.createFile(temp.resolve("not-a-directory"));
        when(db.queryForList(anyString())).thenReturn(List.of(Map.of("audit_id",11L,"task_id",3L,"payload","{}")));
        new ManualResultHistoryExporter(db,file.toString()).exportPending();
        verify(db,never()).update("DELETE FROM manual_result_history_outbox WHERE audit_id=?",11L);
    }
}
