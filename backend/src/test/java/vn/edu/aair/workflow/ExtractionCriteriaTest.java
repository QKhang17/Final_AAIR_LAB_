package vn.edu.aair.workflow;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ExtractionCriteriaTest {
    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void recognizesBilingualNamesAndKeys() {
        var aliases = ExtractionCriteria.aliases(ExtractionCriteria.read(null));
        assertEquals("COMPANY_NAME", aliases.get(ExtractionCriteria.normalize("Tên công ty")));
        assertEquals("INDUSTRY", aliases.get(ExtractionCriteria.normalize("Ngành nghề")));
        assertEquals("REPORT_PERIOD", aliases.get(ExtractionCriteria.normalize("Kỳ báo cáo")));
        assertEquals("REPORT_YEAR", aliases.get(ExtractionCriteria.normalize("nam_bao_cao")));
        assertEquals("REVENUE", aliases.get(ExtractionCriteria.normalize("doanh_thu_thuan")));
        assertEquals("REVENUE", aliases.get(ExtractionCriteria.normalize("REVENUE")));
    }

    @Test
    void completionAcceptsVietnameseLabelsAndStillRequiresSourcePages() {
        var db = mock(JdbcTemplate.class);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("labeler", null));
        when(db.queryForList(startsWith("SELECT id, username, role FROM users"), any(Object[].class)))
                .thenReturn(List.of(Map.of("id", 6L, "username", "labeler", "role", "MANUAL_LABELER")));
        when(db.queryForList(contains("SELECT t.id,t.status,d.title AS document_title"), any(Object[].class)))
                .thenReturn(List.of(Map.of("id", 31L, "status", "IN_PROGRESS", "document_title", "Report.pdf")));
        when(db.queryForList(contains("SELECT n.task_id,n.label_name,n.label_value,n.source_page"), any(Object[].class)))
                .thenReturn(List.of(
                        Map.of("task_id",31L,"label_name","ten_cong_ty","label_value","ACME","source_page",1),
                        Map.of("task_id",31L,"label_name","nganh_nghe","label_value","Services","source_page",2),
                        Map.of("task_id",31L,"label_name","ky_bao_cao","label_value","Q1","source_page",1),
                        Map.of("task_id",31L,"label_name","nam_bao_cao","label_value","2021","source_page",1),
                        Map.of("task_id",31L,"label_name","doanh_thu_thuan","label_value","123","source_page",4)));
        var service = new WorkspaceService(db, null, null);
        assertEquals(true, service.sessionCompletion(21L).get("allDone"));
        when(db.queryForList(contains("SELECT n.task_id,n.label_name,n.label_value,n.source_page"), any(Object[].class)))
                .thenReturn(List.of(
                        Map.of("task_id",31L,"label_name","ten_cong_ty","label_value","ACME","source_page",1),
                        Map.of("task_id",31L,"label_name","nganh_nghe","label_value","Services","source_page",2),
                        Map.of("task_id",31L,"label_name","ky_bao_cao","label_value","Q1","source_page",1),
                        Map.of("task_id",31L,"label_name","nam_bao_cao","label_value","2021","source_page",1),
                        Map.of("task_id",31L,"label_name","doanh_thu_thuan","label_value","123")));
        assertEquals(false, service.sessionCompletion(21L).get("allDone"));
    }
}
