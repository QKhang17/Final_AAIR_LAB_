package vn.edu.aair.workflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ResultDraftFilesTest {
    @TempDir Path folder;

    @Test
    void deletingTaskDraftsLeavesOtherTasksUntouched() {
        var files=new ResultDraftFiles(folder.toString(),new ObjectMapper());
        files.write(31,4,1,List.of()); files.write(31,5,2,List.of()); files.write(32,4,3,List.of());
        files.deleteTask(31);
        assertNull(files.read(31,4)); assertNull(files.read(31,5)); assertNotNull(files.read(32,4));
    }

    @Test
    void handsADraftOverToTheNewAssignee() {
        var files=new ResultDraftFiles(folder.toString(),new ObjectMapper());
        files.write(31,4,7,List.of());
        files.move(31,4,9); files.move(32,4,9);
        assertNull(files.read(31,4)); assertNull(files.read(32,9));
        assertEquals(7,((Number)files.read(31,9).get("revision")).intValue());
    }

    @Test
    void recoversUnsavedEditForSameUserAndTaskAndDeletesOnlyThatDraft() {
        var files = new ResultDraftFiles(folder.toString(), new ObjectMapper());
        var label = new WorkspaceRequests.DraftLabel("Revenue", "123", 5,
                BigDecimal.ONE, "Doanh thu", Map.of("x", .1, "y", .2, "w", .3, "h", .04));
        files.write(31, 4, 7, List.of(label));
        var reopened = new ResultDraftFiles(folder.toString(), new ObjectMapper());
        var saved = reopened.read(31, 4);
        assertEquals(7, ((Number) saved.get("revision")).intValue());
        assertEquals("123", ((Map<?, ?>) ((List<?>) saved.get("labels")).getFirst()).get("labelValue"));
        assertNull(reopened.read(31, 5));
        assertNull(reopened.read(32, 4));
        reopened.delete(31, 4);
        assertNull(reopened.read(31, 4));
    }
}
