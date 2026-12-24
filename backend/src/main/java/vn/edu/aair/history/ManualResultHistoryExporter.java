package vn.edu.aair.history;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.*;

/** Exports the exact draft captured at each successful manual save. */
@Component
public class ManualResultHistoryExporter {
    private static final Logger LOG=LoggerFactory.getLogger(ManualResultHistoryExporter.class);
    private final JdbcTemplate db;
    private final Path directory;

    public ManualResultHistoryExporter(JdbcTemplate db,@Value("${app.manual-result-history.directory:}") String configured) {
        this.db=db;
        Path cwd=Path.of("").toAbsolutePath().normalize();
        Path backend=Files.isRegularFile(cwd.resolve("backend/pom.xml"))?cwd.resolve("backend"):cwd;
        this.directory=configured==null||configured.isBlank()?backend.resolve("history"):Path.of(configured).toAbsolutePath().normalize();
    }

    @Scheduled(fixedDelayString="${app.manual-result-history.delay-ms:5000}")
    @Transactional
    public void exportPending() {
        var rows=db.queryForList("""
                SELECT audit_id,task_id,payload::text AS payload FROM manual_result_history_outbox
                ORDER BY audit_id LIMIT 50 FOR UPDATE SKIP LOCKED
                """);
        for(var row:rows) {
            long auditId=((Number)row.get("audit_id")).longValue();
            long taskId=((Number)row.get("task_id")).longValue();
            try {
                writeSnapshot(taskId,auditId,(String)row.get("payload"));
            } catch(IOException error) {
                LOG.warn("Could not export manual result {} revision {}; will retry",taskId,auditId,error);
                continue;
            }
            db.update("DELETE FROM manual_result_history_outbox WHERE audit_id=?",auditId);
        }
    }

    void writeSnapshot(long taskId,long auditId,String payload) throws IOException {
        Files.createDirectories(directory);
        Path temporary=Files.createTempFile(directory,".manual-",".tmp");
        try {
            Files.writeString(temporary,payload);
            Path target=directory.resolve("manual-task-"+taskId+"-"+auditId+".json");
            try { Files.move(temporary,target,StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING); }
            catch(AtomicMoveNotSupportedException unsupported) { Files.move(temporary,target,StandardCopyOption.REPLACE_EXISTING); }
        } finally { Files.deleteIfExists(temporary); }
    }
}
