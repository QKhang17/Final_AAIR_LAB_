package vn.edu.aair.workflow;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Private, server-side storage for edits that have not been saved as task results. */
@Component
public class ResultDraftFiles {
    private static final Logger LOG=LoggerFactory.getLogger(ResultDraftFiles.class);
    private static final int MAX_BYTES = 2_000_000;
    private final Path directory;
    private final ObjectMapper json;

    public ResultDraftFiles(@Value("${app.result-drafts.directory:./intermediate-results}") String directory,
                            ObjectMapper json) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
        this.json = json;
    }

    private Path file(long taskId, long userId) {
        if (taskId <= 0 || userId <= 0) throw new IllegalArgumentException("Invalid draft identity");
        return directory.resolve("task-" + taskId).resolve("user-" + userId + ".json");
    }

    public synchronized Map<String, Object> read(long taskId, long userId) {
        Path file = file(taskId, userId);
        if (!Files.exists(file)) return null;
        try {
            if (Files.size(file) > MAX_BYTES) throw new IOException("Draft exceeds size limit");
            return json.readValue(Files.readAllBytes(file), new TypeReference<>() {});
        } catch (IOException error) {
            throw WorkspaceService.error(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Something went wrong");
        }
    }

    public synchronized void write(long taskId, long userId, long revision,
                                   List<WorkspaceRequests.DraftLabel> labels) {
        Path target = file(taskId, userId);
        Path temporary = null;
        try {
            byte[] content = json.writeValueAsBytes(Map.of("revision", revision, "labels", labels));
            if (content.length > MAX_BYTES) throw new IOException("Draft exceeds size limit");
            Files.createDirectories(target.getParent());
            temporary = Files.createTempFile(target.getParent(), "draft-", ".tmp");
            Files.write(temporary, content);
            Files.move(temporary, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException error) {
            throw WorkspaceService.error(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Something went wrong");
        } finally {
            if (temporary != null) try { Files.deleteIfExists(temporary); } catch (IOException ignored) { }
        }
    }

    public synchronized void delete(long taskId, long userId) {
        try {
            Files.deleteIfExists(file(taskId, userId));
        } catch (IOException error) {
            throw WorkspaceService.error(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Something went wrong");
        }
    }

    /** Hands an unsaved draft to the user who takes over the task. */
    public synchronized void move(long taskId, long fromUserId, long toUserId) {
        Path source = file(taskId, fromUserId);
        if (!Files.exists(source)) return;
        try {
            Files.move(source, file(taskId, toUserId), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException error) {
            LOG.warn("Could not hand over the draft of task {}", taskId, error);
        }
    }

    /** Remove the private drafts of a task after its database deletion commits. */
    public synchronized void deleteTask(long taskId) {
        if(taskId<=0) throw new IllegalArgumentException("Invalid draft identity");
        Path folder=directory.resolve("task-"+taskId);
        if(!Files.isDirectory(folder,java.nio.file.LinkOption.NOFOLLOW_LINKS)) return;
        try(var entries=Files.newDirectoryStream(folder,"user-*.json")) {
            for(Path entry:entries) {
                if(entry.getFileName().toString().matches("user-[0-9]+\\.json")) Files.deleteIfExists(entry);
            }
        } catch(IOException error) {
            LOG.warn("Could not clean up drafts for deleted task {}",taskId,error);
            return;
        }
        try { Files.deleteIfExists(folder); }
        catch(IOException error) { LOG.warn("Could not remove draft directory for task {}",taskId,error); }
    }
}
