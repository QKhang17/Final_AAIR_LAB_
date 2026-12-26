package vn.edu.aair.workflow;

import vn.edu.aair.accounts.AccountMailService;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import vn.edu.aair.dto.PageResult;
import vn.edu.aair.workflow.WorkspaceRequests.*;
import vn.edu.aair.exception.AuthException;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/** Business rules and row-level access for the existing PostgreSQL schema. */
@Service
@Transactional
public class WorkspaceService {
    public static final Set<String> ROLES = Set.of("USER", "ADMIN", "MANAGER", "AI_LABELER", "MANUAL_LABELER", "REVIEWER", "RESULT_ANALYST", "TERMINOLOGY");
    public static final Set<String> ACCOUNT_MANAGEMENT_ROLES = Set.of("ADMIN", "MANAGER", "TERMINOLOGY");
    public static final List<String> PERMISSION_FEATURES = List.of(
            "DASHBOARD", "USER_MANAGEMENT", "PERMISSION_MANAGEMENT", "AUDIT_LOGS",
            "DOCUMENTS", "SESSIONS", "TASKS", "STATISTICS");
    public static final List<String> PERMISSION_ACTIONS = List.of("READ", "WRITE", "EXECUTE", "DELETE");
    private static final Map<String, String> PERMISSION_LABELS = Map.of(
            "DASHBOARD", "Dashboard",
            "USER_MANAGEMENT", "User Management",
            "PERMISSION_MANAGEMENT", "Permission Management",
            "AUDIT_LOGS", "Audit Logs",
            "DOCUMENTS", "Documents",
            "SESSIONS", "Sessions",
            "TASKS", "Tasks",
            "STATISTICS", "Statistics");
    private static final Map<String, Set<String>> ROLE_PERMISSION_FEATURES = Map.of(
            "ADMIN", Set.of("DASHBOARD", "USER_MANAGEMENT", "PERMISSION_MANAGEMENT", "AUDIT_LOGS"),
            "MANAGER", Set.of("DASHBOARD", "USER_MANAGEMENT", "PERMISSION_MANAGEMENT", "DOCUMENTS", "SESSIONS", "TASKS", "STATISTICS"),
            "TERMINOLOGY", Set.of("DASHBOARD"));
    // Informational views of fixed workflow access. Resource assignment is still checked by each endpoint.
    private static final Map<String, Set<String>> FIXED_ROLE_ACCESS = Map.of(
            "USER", Set.of("DASHBOARD:READ", "TASKS:READ", "DOCUMENTS:READ"),
            "AI_LABELER", Set.of("DASHBOARD:READ", "DOCUMENTS:READ", "TASKS:READ", "TASKS:WRITE", "TASKS:EXECUTE"),
            "MANUAL_LABELER", Set.of("DASHBOARD:READ", "DOCUMENTS:READ", "TASKS:READ", "TASKS:WRITE", "TASKS:EXECUTE"),
            "REVIEWER", Set.of("DASHBOARD:READ", "DOCUMENTS:READ", "TASKS:READ", "TASKS:EXECUTE"),
            "RESULT_ANALYST", Set.of("DASHBOARD:READ", "DOCUMENTS:READ", "TASKS:READ", "TASKS:WRITE", "TASKS:EXECUTE", "STATISTICS:READ"));
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%";
    private static final String USER_COLUMNS = "id, username, email, role, is_active, created_at, created_by";
    private static final List<String> REQUIRED_FINANCIAL_FIELDS = List.of(
            "COMPANY_NAME", "INDUSTRY", "REPORT_PERIOD", "REPORT_YEAR", "REVENUE");
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final AccountMailService accountMail;
    private final ResultDraftFiles draftFiles;
    @Value("${EXTRACTION_CRITERIA_FILE:}")
    private String criteriaFile;

    @Autowired
    public WorkspaceService(JdbcTemplate db, PasswordEncoder passwords, AccountMailService accountMail,
                            ResultDraftFiles draftFiles) {
        this.db = db;
        this.passwords = passwords;
        this.accountMail = accountMail;
        this.draftFiles = draftFiles;
    }

    /** Allows existing service unit tests to construct the service without filesystem access. */
    public WorkspaceService(JdbcTemplate db, PasswordEncoder passwords, AccountMailService accountMail) {
        this(db, passwords, accountMail, null);
    }

    public record Actor(long id, String username, String role) {}
    public Actor actor() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) throw error(HttpStatus.UNAUTHORIZED, "You must sign in");
        var rows = db.queryForList("SELECT id, username, role FROM users WHERE lower(username)=lower(?) AND is_active=true", auth.getName());
        if (rows.isEmpty()) throw error(HttpStatus.UNAUTHORIZED, "Your session is no longer valid");
        var u = rows.getFirst();
        String role = String.valueOf(u.get("role")).trim().toUpperCase(Locale.ROOT);
        return new Actor(id(u, "id"), (String)u.get("username"), role);
    }
    public void require(Actor a, String... roles) {
        if (!Arrays.asList(roles).contains(a.role())) throw error(HttpStatus.FORBIDDEN, "Your role is not allowed to perform this action");
    }
    public static AuthException error(HttpStatus status, String message) {
        return new AuthException(status.name(), status, message);
    }
    private void valid(boolean condition, String message) {
        if (!condition) throw error(HttpStatus.BAD_REQUEST, message);
    }
    private void state(boolean condition, String message) {
        if (!condition) throw error(HttpStatus.CONFLICT, message);
    }
    private void owns(Actor a, Map<String,Object> row, String column) {
        if (!Objects.equals(a.id(), nullableId(row, column))) throw error(HttpStatus.FORBIDDEN, "You are not assigned to or responsible for this data");
    }
    public static long id(Map<String,Object> row, String key) { return ((Number)row.get(key)).longValue(); }
    private static Long nullableId(Map<String,Object> row, String key) {
        return row.get(key) == null ? null : id(row, key);
    }
    private static String normalizeRole(String role) {
        return role == null ? "" : role.trim().toUpperCase(Locale.ROOT);
    }
    private static String normalizePermissionValue(String value, Set<String> allowed, String message) {
        String normalized = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
        if (!allowed.contains(normalized)) throw error(HttpStatus.BAD_REQUEST, message);
        return normalized;
    }
    private boolean usesDynamicPermissions(Actor a) {
        return ACCOUNT_MANAGEMENT_ROLES.contains(a.role());
    }
    private boolean hasPermission(Actor a, String feature, String action) {
        if (!usesDynamicPermissions(a)) return true;
        Boolean override = db.query("SELECT enabled FROM user_permission_overrides WHERE user_id=? AND feature=? AND action=?", rs -> rs.next() ? rs.getBoolean("enabled") : null, a.id(), feature, action);
        if (override != null) return override;
        return count("SELECT COUNT(*) FROM role_permissions WHERE role=? AND feature=? AND action=? AND enabled=true",
                a.role(), feature, action) > 0;
    }
    private void requirePermission(Actor a, String feature, String action) {
        if (!hasPermission(a, feature, action))
            throw error(HttpStatus.FORBIDDEN, "Role " + a.role() + " is not allowed to " + action + " on " + PERMISSION_LABELS.getOrDefault(feature, feature));
    }
    private Map<String,Object> one(String sql, Object... args) {
        var rows = db.queryForList(sql, args);
        if (rows.isEmpty()) throw error(HttpStatus.NOT_FOUND, "Data not found");
        return rows.getFirst();
    }
    private long count(String sql, Object... args) {
        Long val = db.queryForObject(sql, Long.class, args);
        return val == null ? 0L : val;
    }
    private void validatePage(int page, int size) {
        valid(page >= 0 && page <= 1_000_000, "Invalid page");
        valid(size >= 1 && size <= 100, "Page size must be between 1 and 100");
    }
    public void audit(Actor a, String action, String resource, Long resourceId) {
        db.update("INSERT INTO audit_logs(actor_id,action,resource_type,resource_id) VALUES (?,?,?,?)", a.id(), action, resource, resourceId);
    }
    public void audit(Actor a, String action, String resource, Long resourceId, String detail) {
        db.update("INSERT INTO audit_logs(actor_id,action,resource_type,resource_id,detail) VALUES (?,?,?,?,?)", a.id(), action, resource, resourceId, detail);
    }

    public List<Map<String,Object>> users() {
        var a = actor(); require(a, "ADMIN", "MANAGER"); requirePermission(a, "USER_MANAGEMENT", "READ");
        return db.queryForList("SELECT " + USER_COLUMNS + " FROM users ORDER BY id");
    }
    public List<String> accountManagementRoles() {
        var a = actor(); require(a, "ADMIN", "MANAGER"); requirePermission(a, "USER_MANAGEMENT", "READ");
        return ROLES.stream().filter(role -> a.role().equals("ADMIN") || !role.equals("ADMIN")).sorted().toList();
    }
    public List<String> permissionRoles() {
        var a = actor(); require(a, "ADMIN", "MANAGER"); requirePermission(a, "PERMISSION_MANAGEMENT", "READ");
        return ROLES.stream().sorted().toList();
    }
    public List<Map<String,Object>> assignees() {
        var a = actor(); require(a, "MANAGER"); requirePermission(a, "TASKS", "READ");
        return db.queryForList("""
                SELECT id, username, role,
                       CASE WHEN EXISTS (
                           SELECT 1 FROM session_members sm
                           JOIN annotation_sessions s ON s.id=sm.session_id
                           WHERE sm.user_id=u.id AND s.status IN ('DRAFT','ACTIVE')
                       ) OR EXISTS (
                           SELECT 1 FROM annotation_tasks at
                           JOIN annotation_sessions s ON s.id=at.session_id
                           WHERE at.assigned_to=u.id AND at.status<>'APPROVED' AND s.status IN ('DRAFT','ACTIVE')
                       ) THEN 'BUSY' ELSE status END AS status,
                       is_active FROM users u
                WHERE is_active = true
                  AND role IN ('USER','AI_LABELER','MANUAL_LABELER','REVIEWER','RESULT_ANALYST')
                ORDER BY username
                """);
    }
    public Map<String,Object> createUser(CreateUser r) {
        var a = actor(); require(a, "ADMIN", "MANAGER"); requirePermission(a, "USER_MANAGEMENT", "WRITE");
        String requestedRole = r.role() == null ? "" : r.role().trim().toUpperCase(Locale.ROOT);
        valid(ROLES.contains(requestedRole), "Invalid role");
        if ("ADMIN".equals(requestedRole)) require(a, "ADMIN");
        String username = r.username().trim();
        String email = r.email().trim().toLowerCase(Locale.ROOT);
        state(count("SELECT COUNT(*) FROM users WHERE lower(email)=lower(?)", email) == 0,
                "This email address is already in use. Enter a different one");
        String initialPassword = generateInitialPassword();
        var row = one("INSERT INTO users(username,email,password,role,created_by,must_change_password) VALUES (?,?,?,?,?,true) RETURNING " + USER_COLUMNS,
                username, email, passwords.encode(initialPassword), requestedRole, a.username());
        accountMail.sendCredentials(email, username, initialPassword, requestedRole);
        audit(a, "CREATE", "USER", id(row,"id")); return row;
    }
    /** Emails a new temporary password and ends every session of the account. */
    public void resetPassword(long userId) {
        var a = actor(); require(a, "ADMIN", "MANAGER"); requirePermission(a, "USER_MANAGEMENT", "WRITE");
        state(a.id() != userId, "Use Change password for your own account");
        var target = one("SELECT id,username,email,role,is_active FROM users WHERE id=? FOR UPDATE", userId);
        if ("ADMIN".equals(normalizeRole(String.valueOf(target.get("role"))))) require(a, "ADMIN");
        state(Boolean.TRUE.equals(target.get("is_active")), "Activate the account before resetting its password");
        String email = target.get("email") == null ? "" : String.valueOf(target.get("email")).trim();
        state(!email.isBlank(), "This account has no email address to receive a new password");
        String password = generateInitialPassword();
        setPassword(userId, password, true);
        audit(a, "RESET_PASSWORD", "USER", userId);
        // A failed email rolls the change back, so the old password keeps working.
        accountMail.sendPasswordReset(email, String.valueOf(target.get("username")), password);
    }
    private void setPassword(long userId, String password, boolean mustChange) {
        db.update("UPDATE users SET password=?,must_change_password=?,session_version=session_version+1 WHERE id=?",
                passwords.encode(password), mustChange, userId);
    }
    static String generateInitialPassword() {
        var value = new StringBuilder("Aa2@");
        while (value.length() < 16) value.append(PASSWORD_CHARS.charAt(RANDOM.nextInt(PASSWORD_CHARS.length())));
        char[] chars = value.toString().toCharArray();
        for (int i = chars.length - 1; i > 0; i--) {
            int j = RANDOM.nextInt(i + 1);
            char current = chars[i]; chars[i] = chars[j]; chars[j] = current;
        }
        return new String(chars);
    }
    public Map<String,Object> updateUser(long userId, UpdateUser r) {
        var a = actor(); require(a, "ADMIN", "MANAGER"); requirePermission(a, "USER_MANAGEMENT", "WRITE");
        valid(ROLES.contains(r.role()), "Invalid role");
        var target = one("SELECT id,role FROM users WHERE id=? FOR UPDATE", userId);
        if ("ADMIN".equals(target.get("role")) || "ADMIN".equals(r.role())) require(a, "ADMIN");
        if (!Objects.equals(target.get("role"),r.role()))
            state(count("""
                    SELECT count(*) FROM session_members m JOIN annotation_sessions s ON s.id=m.session_id
                    WHERE m.user_id=? AND s.status IN ('DRAFT','ACTIVE')
                    """,userId)==0,"Close the user's active session before changing their role");
        state(a.id()!=userId || (r.active() && r.role().equals("ADMIN")), "You cannot lock or downgrade the admin account you are using");
        var row = one("UPDATE users SET role=?, is_active=? WHERE id=? RETURNING " + USER_COLUMNS, r.role(), r.active(), userId);
        audit(a,"UPDATE_ROLE_STATUS","USER",userId); return row;
    }
    public Map<String,Object> profile() {
        return one("SELECT " + USER_COLUMNS + " FROM users WHERE id=?", actor().id());
    }
    public void password(Password r) {
        var a = actor(); var row = one("SELECT password FROM users WHERE id=? FOR UPDATE", a.id());
        valid(passwords.matches(r.currentPassword(), (String)row.get("password")), "The current password is incorrect");
        valid(r.newPassword().getBytes(StandardCharsets.UTF_8).length<=72,"The password exceeds 72 bytes");
        valid(!r.newPassword().equals(r.currentPassword()),"The new password must be different from the current password");
        setPassword(a.id(), r.newPassword(), false);
        audit(a,"CHANGE_PASSWORD","USER",a.id());
    }
    public List<Map<String,Object>> logs(int page) {
        var a = actor(); require(a,"ADMIN"); requirePermission(a, "AUDIT_LOGS", "READ"); valid(page>=0,"Invalid page");
        return db.queryForList("SELECT l.*,u.username FROM audit_logs l LEFT JOIN users u ON u.id=l.actor_id ORDER BY l.id DESC LIMIT 100 OFFSET ?", (long)page*100);
    }

    public Map<String,Object> permissions(String requestedRole) {
        var a = actor();
        require(a, "ADMIN", "MANAGER");
        String role = normalizePermissionValue(requestedRole, ROLES, "Invalid permission role");
        requirePermission(a, "PERMISSION_MANAGEMENT", "READ");

        boolean managed = ACCOUNT_MANAGEMENT_ROLES.contains(role);
        var rows = managed ? db.queryForList(
                "SELECT feature, action, enabled FROM role_permissions WHERE role=? ORDER BY feature, action", role) : List.<Map<String,Object>>of();
        var enabled = new HashMap<String, Boolean>();
        for (var row : rows)
            enabled.put(row.get("feature") + ":" + row.get("action"), Boolean.TRUE.equals(row.get("enabled")));

        var features = new ArrayList<Map<String,Object>>();
        int enabledCount = 0;
        int totalCount = PERMISSION_FEATURES.size() * PERMISSION_ACTIONS.size();
        int restrictedFeatures = 0;
        for (String feature : PERMISSION_FEATURES) {
            var actions = new LinkedHashMap<String, Boolean>();
            int featureEnabled = 0;
            for (String action : PERMISSION_ACTIONS) {
                boolean value = managed ? ROLE_PERMISSION_FEATURES.get(role).contains(feature)
                        && Boolean.TRUE.equals(enabled.get(feature + ":" + action))
                        : FIXED_ROLE_ACCESS.getOrDefault(role, Set.of()).contains(feature + ":" + action);
                actions.put(action, value);
                if (value) {
                    enabledCount++;
                    featureEnabled++;
                }
            }
            if (featureEnabled == 0) restrictedFeatures++;
            var item = new LinkedHashMap<String,Object>();
            item.put("key", feature);
            item.put("label", PERMISSION_LABELS.get(feature));
            item.put("actions", actions);
            features.add(item);
        }

        var result = new LinkedHashMap<String,Object>();
        result.put("role", role);
        result.put("readOnly", !managed || !a.role().equals("ADMIN"));
        result.put("managed", managed);
        result.put("scope", managed ? "ROLE_PERMISSIONS" : "ASSIGNED_WORKFLOW");
        result.put("members", count("SELECT COUNT(*) FROM users WHERE role=?", role));
        result.put("enabledPermissions", enabledCount);
        result.put("totalPermissions", totalCount);
        result.put("restrictedFeatures", restrictedFeatures);
        result.put("coverage", totalCount == 0 ? 0 : Math.round(enabledCount * 10000.0 / totalCount) / 100.0);
        result.put("features", features);
        return result;
    }

    public Map<String,Object> updatePermissions(String requestedRole, UpdatePermissions request) {
        var a = actor(); require(a, "ADMIN");
        requirePermission(a, "PERMISSION_MANAGEMENT", "WRITE");
        String role = normalizePermissionValue(requestedRole, ACCOUNT_MANAGEMENT_ROLES, "Invalid permission role");
        var seen = new HashSet<String>();
        for (var change : request.permissions()) {
            String feature = normalizePermissionValue(change.feature(), new HashSet<>(PERMISSION_FEATURES), "Invalid permission feature");
            String action = normalizePermissionValue(change.action(), new HashSet<>(PERMISSION_ACTIONS), "Invalid permission action");
            valid(ROLE_PERMISSION_FEATURES.get(role).contains(feature), "The feature is not available to role " + role);
            state(seen.add(feature + ":" + action), "The permission list contains duplicates");
            if (a.role().equals("ADMIN") && role.equals("ADMIN") && feature.equals("PERMISSION_MANAGEMENT")
                    && (action.equals("READ") || action.equals("WRITE")) && !change.enabled())
                throw error(HttpStatus.CONFLICT, "You cannot disable permission management for the admin account you are using");
            db.update("""
                    UPDATE role_permissions
                    SET enabled=?, updated_by=?, updated_at=CURRENT_TIMESTAMP
                    WHERE role=? AND feature=? AND action=?
                    """, change.enabled(), a.id(), role, feature, action);
        }
        audit(a, "UPDATE_PERMISSIONS", "PERMISSION", null);
        return permissions(role);
    }


    public Map<String,Object> userPermissions(long userId) {
        var a = actor(); require(a, "ADMIN"); requirePermission(a, "PERMISSION_MANAGEMENT", "READ");
        var target = one("SELECT id,username,role,is_active FROM users WHERE id=?", userId);
        String role = normalizeRole(String.valueOf(target.get("role")));
        var inheritedRows = ACCOUNT_MANAGEMENT_ROLES.contains(role) ? db.queryForList("SELECT feature,action,enabled FROM role_permissions WHERE role=?", role) : List.<Map<String,Object>>of();
        var inherited = new HashMap<String,Boolean>();
        for (var row : inheritedRows) inherited.put(row.get("feature") + ":" + row.get("action"), Boolean.TRUE.equals(row.get("enabled")));
        var overrideRows = db.queryForList("SELECT feature,action,enabled FROM user_permission_overrides WHERE user_id=?", userId);
        var overrides = new HashMap<String,Boolean>();
        for (var row : overrideRows) overrides.put(row.get("feature") + ":" + row.get("action"), Boolean.TRUE.equals(row.get("enabled")));
        var features = new ArrayList<Map<String,Object>>();
        for (String feature : PERMISSION_FEATURES) {
            var actions = new LinkedHashMap<String,Object>();
            for (String action : PERMISSION_ACTIONS) {
                String key = feature + ":" + action;
                var value = new LinkedHashMap<String,Object>();
                boolean roleEnabled = Boolean.TRUE.equals(inherited.get(key));
                Boolean overrideEnabled = overrides.get(key);
                value.put("roleEnabled", roleEnabled);
                value.put("overrideEnabled", overrideEnabled);
                value.put("effectiveEnabled", overrideEnabled == null ? roleEnabled : overrideEnabled);
                value.put("source", overrideEnabled == null ? "ROLE" : "CUSTOM");
                actions.put(action, value);
            }
            var item = new LinkedHashMap<String,Object>();
            item.put("key", feature); item.put("label", PERMISSION_LABELS.get(feature)); item.put("actions", actions);
            features.add(item);
        }
        var result = new LinkedHashMap<String,Object>();
        result.put("user", target); result.put("features", features); result.put("customCount", overrides.size());
        return result;
    }

    public Map<String,Object> updateUserPermissions(long userId, UpdateUserPermissions request) {
        var a = actor(); require(a, "ADMIN"); requirePermission(a, "PERMISSION_MANAGEMENT", "WRITE");
        var target = one("SELECT id,username,role FROM users WHERE id=? FOR UPDATE", userId);
        state(a.id() != userId, "You cannot override permissions for the admin account you are using");
        var seen = new HashSet<String>();
        var changed = new ArrayList<Map<String,Object>>();
        for (var change : request.permissions()) {
            String feature = normalizePermissionValue(change.feature(), new HashSet<>(PERMISSION_FEATURES), "Invalid permission feature");
            String action = normalizePermissionValue(change.action(), new HashSet<>(PERMISSION_ACTIONS), "Invalid permission action");
            state(seen.add(feature + ":" + action), "The permission list contains duplicates");
            var previous = db.queryForList("SELECT enabled FROM user_permission_overrides WHERE user_id=? AND feature=? AND action=?", userId, feature, action);
            Boolean oldValue = previous.isEmpty() ? null : Boolean.TRUE.equals(previous.getFirst().get("enabled"));
            if (change.enabled() == null) db.update("DELETE FROM user_permission_overrides WHERE user_id=? AND feature=? AND action=?", userId, feature, action);
            else db.update("INSERT INTO user_permission_overrides(user_id,feature,action,enabled,updated_by) VALUES (?,?,?,?,?) ON CONFLICT (user_id,feature,action) DO UPDATE SET enabled=EXCLUDED.enabled,updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP", userId, feature, action, change.enabled(), a.id());
            if (!Objects.equals(oldValue, change.enabled())) { var item = new LinkedHashMap<String,Object>(); item.put("feature", feature); item.put("action", action); item.put("old", oldValue == null ? "INHERIT" : oldValue); item.put("new", change.enabled() == null ? "INHERIT" : change.enabled()); changed.add(item); }
        }
        audit(a, "UPDATE_USER_PERMISSIONS", "USER", userId, jsonValue(Map.of("username", target.get("username"), "changes", changed)));
        return userPermissions(userId);
    }
    // Managers own their resources. Reviewers see tasks only in their assigned sessions.
    private String taskScope(Actor a) {
        return switch (a.role()) {
            case "MANAGER" -> "t.assigned_by="+a.id();
            // Analysts compare AI runs only. This is enforced at the data boundary,
            // so opening a manually labelled task directly cannot bypass the UI.
            case "RESULT_ANALYST" -> "t.task_type='AI' AND EXISTS (SELECT 1 FROM session_members m WHERE m.session_id=t.session_id AND m.user_id="+a.id()+")";
            case "REVIEWER" -> "t.task_type='MANUAL' AND (EXISTS (SELECT 1 FROM session_members m WHERE m.session_id=t.session_id AND m.user_id="+a.id()+") " +
                    "OR EXISTS (SELECT 1 FROM review_cases rc WHERE rc.assigned_to="+a.id()+" AND t.id IN (rc.left_task_id,rc.right_task_id)))";
            default -> "t.assigned_to="+a.id();
        };
    }
    private boolean canReadTask(Actor a, long taskId) {
        return count("SELECT count(*) FROM annotation_tasks t WHERE t.id=? AND ("+taskScope(a)+")", taskId)>0;
    }
    public List<Map<String,Object>> documents() {
        var a=actor();
        if (a.role().equals("MANAGER")) requirePermission(a, "DOCUMENTS", "READ");
        String scope = "EXISTS (SELECT 1 FROM annotation_tasks t WHERE t.document_id=d.id AND ("+taskScope(a)+"))";
        if (a.role().equals("MANAGER")) scope="d.uploaded_by="+a.id();
        return db.queryForList("SELECT d.id,d.title,d.original_name,d.document_type,d.status,d.uploaded_by,u.username AS uploaded_by_username,d.file_size,d.content_type,d.created_at FROM documents d JOIN users u ON u.id=d.uploaded_by WHERE "+scope+" AND d.document_type='PDF' ORDER BY d.id DESC");
    }
    public PageResult<Map<String,Object>> documentsPage(int page, int size, String search, String sort, String direction) {
        validatePage(page,size);
        var a=actor();
        if (a.role().equals("MANAGER")) requirePermission(a, "DOCUMENTS", "READ");
        String sortColumn=switch(sort==null?"":sort){case "title"->"d.title";case "createdAt"->"d.created_at";default->"d.id";};
        String sortDirection="ASC".equalsIgnoreCase(direction)?"ASC":"DESC";
        String scope = "EXISTS (SELECT 1 FROM annotation_tasks t WHERE t.document_id=d.id AND ("+taskScope(a)+"))";
        if (a.role().equals("MANAGER")) scope="d.uploaded_by="+a.id();
        var args=new ArrayList<Object>();
        String filter=scope+" AND d.document_type='PDF'";
        if(search!=null&&!search.isBlank()) {
            filter+=" AND (LOWER(d.title) LIKE LOWER(?) OR LOWER(d.original_name) LIKE LOWER(?))";
            String query="%"+search.trim()+"%"; args.add(query); args.add(query);
        }
        long total=count("SELECT count(*) FROM documents d WHERE "+filter,args.toArray());
        int actualPage=total==0?0:Math.min(page,(int)((total-1)/size));
        var queryArgs=new ArrayList<>(args);
        queryArgs.add(size); queryArgs.add((long)actualPage*size);
        var rows=db.queryForList("SELECT d.id,d.title,d.original_name,d.document_type,d.status,d.uploaded_by,u.username AS uploaded_by_username,d.file_size,d.content_type,d.created_at FROM documents d JOIN users u ON u.id=d.uploaded_by WHERE "+filter+" ORDER BY "+sortColumn+" "+sortDirection+",d.id DESC LIMIT ? OFFSET ?",queryArgs.toArray());
        return PageResult.of(rows,actualPage,size,total);
    }
    public Map<String,Object> document(long documentId) {
        var a=actor(); if (a.role().equals("MANAGER")) requirePermission(a, "DOCUMENTS", "READ");
        var d=one("SELECT * FROM documents WHERE id=?",documentId);
        boolean access=(a.role().equals("MANAGER") && Objects.equals(a.id(),nullableId(d,"uploaded_by")))
                || count("SELECT count(*) FROM annotation_tasks t WHERE t.document_id=? AND ("+taskScope(a)+")",documentId)>0;
        if (!access) throw error(HttpStatus.FORBIDDEN,"You do not have permission to view this document");
        return d;
    }
    public Map<String,Object> createDocument(Document r, String originalName, String storageKey, byte[] content, long fileSize) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a, "DOCUMENTS", "WRITE");
        var d=one("INSERT INTO documents(title,original_name,document_type,uploaded_by,file_data,storage_key,file_size,content_type) VALUES (?,?,'PDF',?,?,?,?, 'application/pdf') RETURNING id,title,original_name,document_type,status,file_size,content_type,created_at",
                r.title(),originalName,a.id(),content,storageKey,fileSize);
        audit(a,"UPLOAD","DOCUMENT",id(d,"id")); return d;
    }
    public void updateDocument(long documentId, Document r) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a, "DOCUMENTS", "WRITE"); owns(a,one("SELECT * FROM documents WHERE id=? FOR UPDATE",documentId),"uploaded_by");
        db.update("UPDATE documents SET title=?,document_type='PDF' WHERE id=?",r.title(),documentId); audit(a,"UPDATE","DOCUMENT",documentId);
    }
    public String deleteDocument(long documentId) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a, "DOCUMENTS", "DELETE"); owns(a,one("SELECT * FROM documents WHERE id=? FOR UPDATE",documentId),"uploaded_by");
        state(count("SELECT count(*) FROM annotation_tasks WHERE document_id=?",documentId)==0,"This document has tasks and cannot be deleted");
        var row=one("SELECT storage_key FROM documents WHERE id=?",documentId);
        db.update("DELETE FROM documents WHERE id=?",documentId); audit(a,"DELETE","DOCUMENT",documentId);
        return row.get("storage_key")==null?null:String.valueOf(row.get("storage_key"));
    }
    public List<Map<String,Object>> sessions() {
        var a=actor(); require(a,"MANAGER"); requirePermission(a, "SESSIONS", "READ");
        var rows=db.queryForList("SELECT * FROM annotation_sessions WHERE created_by=? ORDER BY id DESC",a.id());
        for(var r:rows) r.put("members",db.queryForList("SELECT u.id,u.username,u.role FROM users u JOIN session_members m ON m.user_id=u.id WHERE m.session_id=? ORDER BY u.username",id(r,"id")));
        return rows;
    }
    public PageResult<Map<String,Object>> sessionsPage(int page, int size, String requestedStatus, String search) {
        validatePage(page,size);
        var a=actor(); require(a,"MANAGER"); requirePermission(a,"SESSIONS","READ");
        String status=requestedStatus==null?null:requestedStatus.trim().toUpperCase(Locale.ROOT);
        if(status!=null&&!status.isBlank()) valid(Set.of("DRAFT","ACTIVE","CLOSED").contains(status),"Invalid session status");
        var args=new ArrayList<Object>(); args.add(a.id());
        String filter="created_by=?";
        if(status!=null&&!status.isBlank()){filter+=" AND status=?";args.add(status);}
        if(search!=null&&!search.isBlank()){filter+=" AND (LOWER(name) LIKE LOWER(?) OR LOWER(COALESCE(description,'')) LIKE LOWER(?))";String query="%"+search.trim()+"%";args.add(query);args.add(query);}
        long total=count("SELECT count(*) FROM annotation_sessions WHERE "+filter,args.toArray());
        int actualPage=total==0?0:Math.min(page,(int)((total-1)/size));
        var pageArgs=new ArrayList<>(args);pageArgs.add(size);pageArgs.add((long)actualPage*size);
        var rows=db.queryForList("SELECT * FROM annotation_sessions WHERE "+filter+" ORDER BY id DESC LIMIT ? OFFSET ?",pageArgs.toArray());
        if(!rows.isEmpty()) {
            String placeholders=String.join(",",Collections.nCopies(rows.size(),"?"));
            Object[] ids=rows.stream().map(row->row.get("id")).toArray();
            var members=db.queryForList("SELECT m.session_id,u.id,u.username,u.role FROM session_members m JOIN users u ON u.id=m.user_id WHERE m.session_id IN ("+placeholders+") ORDER BY u.username",ids);
            var membersBySession=new HashMap<Long,List<Map<String,Object>>>();
            for(var member:members) membersBySession.computeIfAbsent(((Number)member.get("session_id")).longValue(),ignored->new ArrayList<>()).add(member);
            for(var row:rows) {
                var attached=membersBySession.getOrDefault(id(row,"id"),List.of()).stream().map(member->{
                    var clean=new LinkedHashMap<String,Object>(member); clean.remove("session_id"); return (Map<String,Object>)clean;
                }).toList();
                row.put("members",attached);
            }
        }
        var summary=new LinkedHashMap<String,Long>();
        for(var row:db.queryForList("SELECT status,count(*) AS total FROM annotation_sessions WHERE created_by=? GROUP BY status",a.id()))
            summary.put(String.valueOf(row.get("status")),((Number)row.get("total")).longValue());
        return PageResult.of(rows,actualPage,size,total,summary);
    }
    private Map<String,Object> ownSession(Actor a,long sessionId) {
        var s=one("SELECT * FROM annotation_sessions WHERE id=? FOR UPDATE",sessionId); owns(a,s,"created_by"); return s;
    }
    public void deleteSession(long sessionId) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a,"SESSIONS","DELETE");
        ownSession(a,sessionId);
        var taskIds=db.queryForList("SELECT id FROM annotation_tasks WHERE session_id=? FOR UPDATE",sessionId)
                .stream().map(row->id(row,"id")).toList();
        releaseAssignedUsers(sessionId);
        db.update("DELETE FROM annotation_tasks WHERE session_id=?",sessionId);
        db.update("DELETE FROM annotation_sessions WHERE id=?",sessionId);
        audit(a,"DELETE","SESSION",sessionId);
        if(draftFiles!=null && !taskIds.isEmpty()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override public void afterCommit() {
                    taskIds.forEach(draftFiles::deleteTask);
                }
            });
        }
    }
    @Transactional(rollbackFor = Throwable.class)
    public Map<String,Object> createSession(Session r) {
        var a = actor();
        require(a, "MANAGER");
        requirePermission(a, "SESSIONS", "WRITE");
        valid(r != null, "Session data is required");
        valid(r.name() != null, "Session name is required");
        String trimmedName = r.name().trim();
        valid(!trimmedName.isBlank(), "Session name is required");
        valid(trimmedName.length() <= 150, "Session name must be at most 150 characters");
        valid(r.description() == null || r.description().length() <= 10000, "Description must be at most 10,000 characters");
        valid(r.sessionType() != null && Set.of("AI", "MANUAL").contains(r.sessionType().trim()), "Session type must be AI or MANUAL");
        String sessionType = r.sessionType().trim();
        valid(r.dueAt() != null && r.dueAt().isAfter(java.time.LocalDateTime.now()), "Session due date must be in the future");
        String description = r.description() == null ? null : r.description().trim();

        // 1-6. Assignment, role, active, availability validation
        validateSessionAssignment(sessionType, r);

        // 7. Validate documents & assistanceMode consistency before persistence
        List<Long> documentIds = r.documents() == null ? List.of() : r.documents().stream().distinct().toList();
        for (Long docId : documentIds) {
            valid(docId != null, "Document ID is required");
            owns(a, one("SELECT * FROM documents WHERE id=? FOR SHARE", docId), "uploaded_by");
        }
        String assistanceMode = sessionType.equals("AI") ? "AI_ASSISTED" : normalizeAssistanceMode(r.assistanceMode());

        // 8. Collect assigned members
        Set<Long> memberIds = new LinkedHashSet<>();
        if ("MANUAL".equalsIgnoreCase(sessionType)) {
            if (r.manualLabelerIds() != null) memberIds.addAll(r.manualLabelerIds());
            if (r.reviewerId() != null) memberIds.add(r.reviewerId());
        } else if ("AI".equalsIgnoreCase(sessionType)) {
            if (r.aiLabelerId() != null) memberIds.add(r.aiLabelerId());
            if (r.analystId() != null) memberIds.add(r.analystId());
        }

        // 9. Atomically claim each assigned user: AVAILABLE -> BUSY (concurrency-safe)
        claimAssignedUsers(memberIds);

        // 10. Assign the function selected by the manager to generic USER accounts.
        assignSessionRoles(sessionType, r);

        // 11. Insert annotation_sessions
        Map<String,Object> s;
        if (r.analystId() == null) {
            s = one("""
                    INSERT INTO annotation_sessions(name, description, session_type, status, due_at, created_by, started_at, ended_at)
                    VALUES (?, ?, ?, 'ACTIVE', ?, ?, CURRENT_TIMESTAMP, NULL)
                    RETURNING *
                    """,
                    trimmedName, description, sessionType, r.dueAt(), a.id());
        } else {
            s = one("""
                    INSERT INTO annotation_sessions(name, description, session_type, status, due_at, created_by, analyst_id, started_at, ended_at)
                    VALUES (?, ?, ?, 'ACTIVE', ?, ?, ?, CURRENT_TIMESTAMP, NULL)
                    RETURNING *
                    """,
                    trimmedName, description, sessionType, r.dueAt(), a.id(), r.analystId());
        }
        long sessionId = id(s, "id");
        audit(a, "CREATE", "SESSION", sessionId);

        // 12. Insert session_members
        for (Long userId : memberIds) {
            db.update("INSERT INTO session_members(session_id, user_id) VALUES (?, ?)", sessionId, userId);
        }

        // 13. Create annotation_tasks for documents and labelers
        for (Long docId : documentIds) {
            if ("MANUAL".equalsIgnoreCase(sessionType)) {
                if (r.manualLabelerIds() != null) {
                    for (Long manualId : r.manualLabelerIds()) {
                        var t = one("""
                                INSERT INTO annotation_tasks(document_id, session_id, task_type, assigned_to, assigned_by, due_at, assistance_mode)
                                VALUES (?, ?, ?, ?, ?, ?, ?)
                                RETURNING *
                                """,
                                docId, sessionId, "MANUAL", manualId, a.id(), r.dueAt(), assistanceMode);
                        audit(a, "CREATE", "TASK", id(t, "id"));
                    }
                }
            } else if ("AI".equalsIgnoreCase(sessionType)) {
                if (r.aiLabelerId() != null) {
                    var t = one("""
                            INSERT INTO annotation_tasks(document_id, session_id, task_type, assigned_to, assigned_by, due_at, assistance_mode)
                            VALUES (?, ?, ?, ?, ?, ?, ?)
                            RETURNING *
                            """,
                            docId, sessionId, "AI", r.aiLabelerId(), a.id(), r.dueAt(), "AI_ASSISTED");
                    audit(a, "CREATE", "TASK", id(t, "id"));
                    // Queue one extraction for each document when the session is created.
                    // The worker uses the assigned labeler's identity to access the task.
                    db.update("""
                            INSERT INTO ai_extraction_jobs(id,task_id,requested_by,requested_username,provider)
                            SELECT ?,?,id,username,'Gemini' FROM users WHERE id=?
                            ON CONFLICT DO NOTHING
                            """, UUID.randomUUID(), id(t,"id"), r.aiLabelerId());
                }
            }
            if ("MANUAL".equals(sessionType) && "AI_ASSISTED".equals(assistanceMode)) {
                // The queue entry commits with the session and its two assignments.
                db.update("""
                        INSERT INTO manual_session_ai_jobs(id,session_id,document_id)
                        VALUES (?,?,?) ON CONFLICT (session_id,document_id) DO NOTHING
                        """, UUID.randomUUID(), sessionId, docId);
            }
        }

        return s;
    }

    private void claimAssignedUsers(Set<Long> userIds) {
        for (Long userId : userIds) {
            int updated = db.update("""
                    UPDATE users
                    SET status = 'BUSY'
                    WHERE id = ?
                      AND status = 'AVAILABLE'
                    """, userId);
            if (updated != 1) {
                var rows = db.queryForList("SELECT id, username, role, is_active FROM users WHERE id=?", userId);
                String identifier = rows.isEmpty() || rows.getFirst().get("username") == null
                        ? String.valueOf(userId)
                        : String.valueOf(rows.getFirst().get("username"));
                throw error(HttpStatus.BAD_REQUEST, "User " + identifier + " is not available: User is currently BUSY and cannot be assigned to a new session.");
            }
        }
    }

    private void assignSessionRoles(String sessionType, Session r) {
        if ("MANUAL".equalsIgnoreCase(sessionType)) {
            for (Long userId : r.manualLabelerIds()) {
                assignSessionRole(userId, "MANUAL_LABELER");
            }
            assignSessionRole(r.reviewerId(), "REVIEWER");
        } else {
            assignSessionRole(r.aiLabelerId(), "AI_LABELER");
            assignSessionRole(r.analystId(), "RESULT_ANALYST");
        }
    }

    private void assignSessionRole(Long userId, String role) {
        switch (role) {
            case "MANUAL_LABELER" -> db.update("UPDATE users SET role='MANUAL_LABELER' WHERE id=? AND role IN ('USER','AI_LABELER')", userId);
            case "AI_LABELER" -> db.update("UPDATE users SET role='AI_LABELER' WHERE id=? AND role IN ('USER','MANUAL_LABELER')", userId);
            case "REVIEWER" -> db.update("UPDATE users SET role='REVIEWER' WHERE id=? AND role='USER'", userId);
            case "RESULT_ANALYST" -> db.update("UPDATE users SET role='RESULT_ANALYST' WHERE id=? AND role='USER'", userId);
            default -> throw new IllegalArgumentException("Not a session role: " + role);
        }
    }

    private void validateSessionAssignment(String sessionType, Session r) {
        if ("MANUAL".equalsIgnoreCase(sessionType)) {
            valid(r.manualLabelerIds() != null && r.manualLabelerIds().size() == 2,
                    "Manual session requires exactly 2 manual labelers.");
            valid(r.manualLabelerIds().stream().allMatch(Objects::nonNull),
                    "Manual labeler ID is required");
            valid(r.aiLabelerId() == null,
                    "AI labeler cannot be assigned to a MANUAL session.");
            valid(r.analystId() == null,
                    "Result Analyst cannot be assigned to a MANUAL session.");
            valid(r.reviewerId() != null,
                    "Reviewer is required.");

            // Duplicate-function validation: all assigned user IDs must be unique
            List<Long> assignedIds = new ArrayList<>(r.manualLabelerIds());
            assignedIds.add(r.reviewerId());
            validateNoDuplicateFunctions(assignedIds);

            // 4. Validate user roles & 5. Validate active users
            for (Long manualId : r.manualLabelerIds()) {
                validateAssignmentUser(manualId, "MANUAL_LABELER");
            }
            validateAssignmentUser(r.reviewerId(), "REVIEWER");

            // 6. Validate previous-session availability
            for (Long manualId : r.manualLabelerIds()) {
                validateUserAvailability(manualId);
            }
            validateUserAvailability(r.reviewerId());
        } else if ("AI".equalsIgnoreCase(sessionType)) {
            valid(r.aiLabelerId() != null,
                    "AI session requires exactly 1 AI labeler.");
            valid(r.manualLabelerIds() == null || r.manualLabelerIds().isEmpty(),
                    "Manual labeler cannot be assigned to an AI session.");
            valid(r.reviewerId() == null,
                    "Reviewer cannot be assigned to an AI session.");
            valid(r.analystId() != null,
                    "AI session requires exactly 1 Result Analyst.");

            // Duplicate-function validation: all assigned user IDs must be unique
            List<Long> assignedIds = new ArrayList<>();
            assignedIds.add(r.aiLabelerId());
            assignedIds.add(r.analystId());
            validateNoDuplicateFunctions(assignedIds);

            // 4. Validate user roles & 5. Validate active users
            validateAssignmentUser(r.aiLabelerId(), "AI_LABELER");
            validateAssignmentUser(r.analystId(), "RESULT_ANALYST");

            // 6. Validate previous-session availability
            validateUserAvailability(r.aiLabelerId());
            validateUserAvailability(r.analystId());
        }
    }

    private void validateNoDuplicateFunctions(List<Long> assignedUserIds) {
        valid(new HashSet<>(assignedUserIds).size() == assignedUserIds.size(),
                "A user cannot have multiple functions in the same session.");
    }

    private void validateAssignmentUser(Long userId, String... expectedRoles) {
        valid(userId != null, "User ID is required");
        var rows = db.queryForList("SELECT id, username, role, is_active FROM users WHERE id=?", userId);
        valid(!rows.isEmpty(), "User " + userId + " does not exist");
        var u = rows.getFirst();
        String identifier = u.get("username") != null ? String.valueOf(u.get("username")) : String.valueOf(userId);
        java.util.Set<String> allowed = new java.util.HashSet<>(java.util.Arrays.asList(expectedRoles));
        allowed.add("USER");
        if (allowed.contains("AI_LABELER")) allowed.add("MANUAL_LABELER");
        if (allowed.contains("MANUAL_LABELER")) allowed.add("AI_LABELER");
        valid(allowed.contains(String.valueOf(u.get("role"))),
                "User " + identifier + " does not have an eligible role for this session.");
        valid(Boolean.TRUE.equals(u.get("is_active")), "User " + identifier + " is inactive.");
        if (!"USER".equals(u.get("role")) && !java.util.Arrays.asList(expectedRoles).contains(u.get("role"))) {
            state(count("""
                    SELECT count(*) FROM session_members m
                    JOIN annotation_sessions s ON s.id=m.session_id
                    WHERE m.user_id=? AND s.status IN ('DRAFT','ACTIVE')
                    """, userId)==0, "Close the user's current session before changing their labeling role");
        }
    }

    public boolean isUserAvailable(long userId) {
        var rows = db.queryForList("SELECT status FROM users WHERE id=?", userId);
        if (rows.isEmpty()) {
            return false;
        }
        Object status = rows.getFirst().get("status");
        return "AVAILABLE".equalsIgnoreCase(status != null ? status.toString() : "");
    }

    public void validateUserAvailability(Long userId) {
        if (!isUserAvailable(userId)) {
            var rows = db.queryForList("SELECT id, username, role, is_active FROM users WHERE id=?", userId);
            String identifier = rows.isEmpty() || rows.getFirst().get("username") == null
                    ? String.valueOf(userId)
                    : String.valueOf(rows.getFirst().get("username"));
            throw error(HttpStatus.BAD_REQUEST, "User " + identifier + " is not available: User is currently BUSY and cannot be assigned to a new session.");
        }
    }
    private LocalDateTime toLocalDateTime(Object value) {
        if (value == null) return null;
        if (value instanceof LocalDateTime ldt) return ldt;
        if (value instanceof java.sql.Timestamp ts) return ts.toLocalDateTime();
        if (value instanceof java.time.OffsetDateTime odt) return odt.toLocalDateTime();
        if (value instanceof java.time.ZonedDateTime zdt) return zdt.toLocalDateTime();
        if (value instanceof java.time.Instant instant) return LocalDateTime.ofInstant(instant, java.time.ZoneId.systemDefault());
        return LocalDateTime.parse(value.toString());
    }

    /** Renames a session, moves its due date and hands the open work of a member to another user, all or nothing. */
    public void editSession(long sessionId, SessionEdit r) {
        var a=actor();require(a,"MANAGER");requirePermission(a,"SESSIONS","WRITE");
        var s=ownSession(a,sessionId);state(!"CLOSED".equals(s.get("status")),"This session is closed");
        String description=r.description()==null||r.description().isBlank()?null:r.description().trim();
        db.update("UPDATE annotation_sessions SET name=?,description=? WHERE id=?",r.name().trim(),description,sessionId);
        if(r.dueAt()!=null) moveDueDate(sessionId,toLocalDateTime(s.get("due_at")),r.dueAt());
        audit(a,"UPDATE","SESSION",sessionId,r.dueAt()==null?null:"Due date: "+s.get("due_at")+" → "+r.dueAt());
        if(r.replacements()!=null && !r.replacements().isEmpty()) replaceMembers(a,s,r.replacements());
    }

    /** Work that had its own deadline keeps it; only deadlines copied from the session move. */
    private void moveDueDate(long sessionId,LocalDateTime oldDue,LocalDateTime newDue) {
        db.update("UPDATE annotation_sessions SET due_at=? WHERE id=?",newDue,sessionId);
        db.update("UPDATE annotation_tasks SET due_at=? WHERE session_id=? AND status<>'APPROVED' AND due_at=?",newDue,sessionId,oldDue);
        db.update("""
                UPDATE review_cases rc SET due_at=? FROM annotation_tasks t
                WHERE t.id=rc.left_task_id AND t.session_id=? AND rc.status<>'COMPLETED' AND rc.due_at=?
                """,newDue,sessionId,oldDue);
    }

    private void replaceMembers(Actor a,Map<String,Object> session,List<Replacement> replacements) {
        long sessionId=id(session,"id");
        var members=new LinkedHashMap<Long,Map<String,Object>>();
        for(var member:db.queryForList("SELECT u.id,u.username,u.role FROM users u JOIN session_members m ON m.user_id=u.id WHERE m.session_id=? ORDER BY u.id",sessionId))
            members.put(id(member,"id"),member);
        var incoming=new LinkedHashSet<Long>();
        valid(replacements.stream().map(Replacement::fromUserId).distinct().count()==replacements.size(),"A member can be replaced only once");
        for(var replacement:replacements) {
            valid(members.containsKey(replacement.fromUserId()),"The replaced user is not a member of this session");
            valid(!members.containsKey(replacement.toUserId()) && incoming.add(replacement.toUserId()),
                    "A user cannot have multiple functions in the same session.");
            validateAssignmentUser(replacement.toUserId(),String.valueOf(members.get(replacement.fromUserId()).get("role")));
            validateUserAvailability(replacement.toUserId());
        }
        claimAssignedUsers(incoming);
        for(var replacement:replacements) {
            long from=replacement.fromUserId(),to=replacement.toUserId();
            String role=String.valueOf(members.get(from).get("role"));
            assignSessionRole(to,role);
            switch(role) {
                case "AI_LABELER","MANUAL_LABELER" -> handOverTasks(sessionId,from,to);
                case "REVIEWER" -> handOverReviews(sessionId,from,to);
                default -> db.update("UPDATE annotation_sessions SET analyst_id=? WHERE id=?",to,sessionId);
            }
            db.update("UPDATE session_members SET user_id=? WHERE session_id=? AND user_id=?",to,sessionId,from);
            db.update("""
                    UPDATE users SET status='AVAILABLE' WHERE id=? AND status='BUSY' AND NOT EXISTS (
                        SELECT 1 FROM session_members m JOIN annotation_sessions s ON s.id=m.session_id
                        WHERE m.user_id=users.id AND s.status<>'CLOSED')
                    """,from);
            String newName=String.valueOf(one("SELECT username FROM users WHERE id=?",to).get("username"));
            audit(a,"REPLACE_MEMBER","SESSION",sessionId,role+": "+members.get(from).get("username")+" → "+newName);
        }
    }

    /** Approved tasks keep the user who did them; everything still open moves with its values and drafts. */
    private void handOverTasks(long sessionId,long from,long to) {
        var taskIds=db.queryForList("SELECT id FROM annotation_tasks WHERE session_id=? AND assigned_to=? AND status<>'APPROVED' ORDER BY id FOR UPDATE",sessionId,from)
                .stream().map(row->id(row,"id")).toList();
        for(long taskId:taskIds) {
            var jobs=db.queryForList("SELECT status FROM ai_extraction_jobs WHERE task_id=? AND status<>'COMPLETED' FOR UPDATE",taskId);
            state(jobs.stream().noneMatch(job->"RUNNING".equals(job.get("status"))),
                    "AI is still processing a document of this member. Try again when it has finished");
            db.update("UPDATE ai_extraction_jobs SET requested_by=u.id,requested_username=u.username FROM users u WHERE u.id=? AND task_id=? AND ai_extraction_jobs.status<>'COMPLETED'",to,taskId);
            db.update("UPDATE annotation_tasks SET assigned_to=? WHERE id=?",to,taskId);
            db.update("UPDATE annotations SET created_by=? WHERE task_id=? AND created_by=?",to,taskId,from);
            db.update("UPDATE manual_result_drafts SET user_id=? WHERE task_id=? AND user_id=?",to,taskId,from);
            db.update("""
                    UPDATE work_time_entries SET ended_at=GREATEST(started_at,last_heartbeat_at),stop_reason='STALE'
                    WHERE task_id=? AND user_id=? AND ended_at IS NULL
                    """,taskId,from);
        }
        if(draftFiles!=null && !taskIds.isEmpty()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override public void afterCommit() {
                    taskIds.forEach(taskId->draftFiles.move(taskId,from,to));
                }
            });
        }
    }

    /** Completed cases move too, so the new reviewer sees the whole session; each decision keeps who made it. */
    private void handOverReviews(long sessionId,long from,long to) {
        db.update("""
                UPDATE work_time_entries w SET ended_at=GREATEST(w.started_at,w.last_heartbeat_at),stop_reason='STALE'
                FROM review_cases rc JOIN annotation_tasks t ON t.id=rc.left_task_id
                WHERE w.review_case_id=rc.id AND t.session_id=? AND w.user_id=? AND w.ended_at IS NULL
                """,sessionId,from);
        db.update("""
                UPDATE review_cases rc SET assigned_to=? FROM annotation_tasks t
                WHERE t.id=rc.left_task_id AND t.session_id=? AND rc.assigned_to=?
                """,to,sessionId,from);
    }

    public record ExportFile(String name,String contentType,byte[] content) {}

    /** Exports the approved values of a session. Documents that are not approved are listed without values. */
    @Transactional(readOnly=true)
    public ExportFile exportSession(long sessionId,String format,boolean vietnamese) {
        var a=actor();require(a,"MANAGER");requirePermission(a,"SESSIONS","READ");
        valid(Set.of("xlsx","csv").contains(format),"The export format must be xlsx or csv");
        var session=one("SELECT * FROM annotation_sessions WHERE id=?",sessionId);owns(a,session,"created_by");
        var valuesByTask=new HashMap<Long,List<SessionExport.Value>>();
        // Paired manual work: the reviewer's final value, not the value of either labeler.
        collectValues(valuesByTask,db.queryForList("""
                SELECT rc.left_task_id AS task_id,f.field_name AS label,f.final_value AS value,
                       COALESCE(f.final_source_page,CASE WHEN f.selected_source='RIGHT' THEN f.right_source_page ELSE f.left_source_page END,rn.source_page) AS page,
                       u.username AS approved_by,rc.completed_at AS approved_at
                FROM review_cases rc
                JOIN annotation_tasks t ON t.id=rc.left_task_id
                JOIN review_field_decisions f ON f.review_case_id=rc.id
                LEFT JOIN users u ON u.id=f.reviewed_by
                LEFT JOIN LATERAL (
                    SELECT n.source_page FROM annotations n
                    WHERE n.task_id=rc.left_task_id AND upper(regexp_replace(btrim(n.label_name),'\\s+','_','g'))=f.field_key
                    ORDER BY n.id DESC LIMIT 1) rn ON TRUE
                WHERE t.session_id=? AND rc.status='COMPLETED' ORDER BY f.id
                """,sessionId));
        // AI work approved by the analyst, and single manual tasks approved without a pair.
        collectValues(valuesByTask,db.queryForList("""
                SELECT t.id AS task_id,n.label_name AS label,n.label_value AS value,n.source_page AS page,
                       u.username AS approved_by,COALESCE(c.completed_at,rd.reviewed_at) AS approved_at
                FROM annotation_tasks t
                JOIN annotations n ON n.task_id=t.id
                LEFT JOIN result_analysis_completions c ON c.task_id=t.id
                LEFT JOIN review_decisions rd ON rd.task_id=t.id
                LEFT JOIN users u ON u.id=COALESCE(c.completed_by,rd.reviewed_by)
                WHERE t.session_id=? AND t.status='APPROVED' AND NOT EXISTS (
                    SELECT 1 FROM review_cases rc WHERE rc.status='COMPLETED' AND t.id IN (rc.left_task_id,rc.right_task_id))
                ORDER BY n.id
                """,sessionId));
        state(!valuesByTask.isEmpty(),"This session has no approved results to export yet");
        var documents=new ArrayList<SessionExport.DocumentResult>();
        var tasksByDocument=new LinkedHashMap<Long,List<Map<String,Object>>>();
        for(var task:db.queryForList("""
                SELECT t.id,t.document_id,d.title,d.original_name FROM annotation_tasks t
                JOIN documents d ON d.id=t.document_id WHERE t.session_id=? ORDER BY d.title,d.id,t.id
                """,sessionId))
            tasksByDocument.computeIfAbsent(id(task,"document_id"),ignored->new ArrayList<>()).add(task);
        for(var tasks:tasksByDocument.values()) {
            String title=String.valueOf(tasks.getFirst().get("title")),file=String.valueOf(tasks.getFirst().get("original_name"));
            var approved=tasks.stream().map(task->valuesByTask.get(id(task,"id"))).filter(Objects::nonNull).toList();
            if(approved.isEmpty()) documents.add(new SessionExport.DocumentResult(title,file,false,List.of()));
            approved.forEach(values->documents.add(new SessionExport.DocumentResult(title,file,true,values)));
        }
        var export=new SessionExport(documents,ExtractionCriteria.read(criteriaFile),vietnamese);
        String name=String.valueOf(session.get("name")).replaceAll("[\\p{Cntrl}\\\\/:*?\"<>|]+","_").trim()+"."+format;
        return "csv".equals(format)
                ? new ExportFile(name,"text/csv;charset=UTF-8",export.csv())
                : new ExportFile(name,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",export.workbook());
    }

    private void collectValues(Map<Long,List<SessionExport.Value>> target,List<Map<String,Object>> rows) {
        for(var row:rows) {
            Number page=(Number)row.get("page");
            target.computeIfAbsent(id(row,"task_id"),ignored->new ArrayList<>()).add(new SessionExport.Value(
                    String.valueOf(row.get("label")),(String)row.get("value"),page==null?null:page.intValue(),
                    (String)row.get("approved_by"),toLocalDateTime(row.get("approved_at"))));
        }
    }

    public void members(long sessionId, Members r) {
        var a=actor();require(a,"MANAGER"); requirePermission(a, "SESSIONS", "WRITE"); var s=ownSession(a,sessionId); state(!s.get("status").equals("CLOSED"),"This session is closed");
        long existing=count("SELECT count(*) FROM session_members WHERE session_id=?",sessionId);
        if (existing>0 && java.time.LocalDateTime.now().isBefore(toLocalDateTime(s.get("due_at"))))
            throw error(HttpStatus.CONFLICT,"Members can only be changed after the due date");
        var requested=new HashSet<>(r.userIds());
        var requestedAnalystIds = new LinkedHashSet<Long>();
        var roleCounts = new HashMap<String, Long>();
        for(long userId:requested.stream().sorted().toList()) {
            var u=one("SELECT role,is_active FROM users WHERE id=? FOR UPDATE",userId);
            valid(Boolean.TRUE.equals(u.get("is_active")) && Set.of("AI_LABELER","MANUAL_LABELER","REVIEWER","RESULT_ANALYST").contains(u.get("role")),"Members must be active users with eligible roles");
            roleCounts.merge(String.valueOf(u.get("role")), 1L, Long::sum);
            if ("RESULT_ANALYST".equals(String.valueOf(u.get("role")))) requestedAnalystIds.add(userId);
            valid(count("SELECT count(*) FROM session_members m JOIN annotation_sessions s ON s.id=m.session_id WHERE m.user_id=? AND m.session_id<>? AND s.status IN ('DRAFT','ACTIVE')",userId,sessionId)==0,"Each user can belong to only one active session");
        }
        valid(requestedAnalystIds.size() <= 1, "A session can have only one Result Analyst");
        valid(!"MANUAL".equalsIgnoreCase(String.valueOf(s.get("session_type"))) || requestedAnalystIds.isEmpty(),
                "Manual sessions cannot have a Result Analyst");
        var expectedRoles = "MANUAL".equals(s.get("session_type"))
                ? Map.of("MANUAL_LABELER", 2L, "REVIEWER", 1L)
                : Map.of("AI_LABELER", 1L, "RESULT_ANALYST", 1L);
        valid(roleCounts.equals(expectedRoles), "The session must retain its required assignment roles");
        for (var review : db.queryForList("""
                SELECT DISTINCT rc.assigned_to FROM review_cases rc
                JOIN annotation_tasks t ON t.id=rc.left_task_id
                WHERE t.session_id=? AND rc.status IN ('PENDING','IN_PROGRESS')
                """, sessionId))
            state(requested.contains(id(review,"assigned_to")), "Cannot remove a reviewer with an open case");
        for(var t:db.queryForList("SELECT assigned_to FROM annotation_tasks WHERE session_id=? AND assigned_to IS NOT NULL AND status<>'APPROVED'",sessionId))
            state(requested.contains(id(t,"assigned_to")),"A member with unfinished tasks cannot be removed");
        releaseAssignedUsers(sessionId);
        db.update("DELETE FROM session_members WHERE session_id=?",sessionId);
        for(long userId:requested.stream().sorted().toList()) {
            db.update("INSERT INTO session_members(session_id,user_id) VALUES (?,?)",sessionId,userId);
            db.update("UPDATE users SET status='BUSY' WHERE id=?",userId);
        }
        Long analystId = requestedAnalystIds.isEmpty() ? null : requestedAnalystIds.getFirst();
        db.update("UPDATE annotation_sessions SET analyst_id=? WHERE id=?", analystId, sessionId);
        audit(a,"UPDATE_MEMBERS","SESSION",sessionId);
    }
    public void sessionState(long sessionId, State r) {
        var a=actor();require(a,"MANAGER");requirePermission(a, "SESSIONS", "EXECUTE");var s=ownSession(a,sessionId);
        state((s.get("status").equals("DRAFT") && r.status().equals("ACTIVE")) || (s.get("status").equals("ACTIVE") && r.status().equals("CLOSED")),"Only DRAFT → ACTIVE → CLOSED transitions are allowed");
        if(r.status().equals("CLOSED")) state(count("SELECT count(*) FROM annotation_tasks WHERE session_id=? AND status<>'APPROVED'",sessionId)==0,"Some tasks have not been approved");
        db.update("UPDATE annotation_sessions SET status=?,started_at=CASE WHEN ?='ACTIVE' THEN CURRENT_TIMESTAMP ELSE started_at END,ended_at=CASE WHEN ?='CLOSED' THEN CURRENT_TIMESTAMP ELSE ended_at END WHERE id=?",r.status(),r.status(),r.status(),sessionId);
        audit(a,"STATUS_"+r.status(),"SESSION",sessionId);
        if ("CLOSED".equals(r.status())) {
            releaseAssignedUsers(sessionId);
        }
    }

    private void releaseAssignedUsers(long sessionId) {
        db.update("""
                UPDATE users u
                SET status = 'AVAILABLE'
                WHERE u.id IN (
                    SELECT sm.user_id
                    FROM session_members sm
                    WHERE sm.session_id = ?
                )
                  AND u.status = 'BUSY'
                  AND NOT EXISTS (
                    SELECT 1
                    FROM session_members other_sm
                    JOIN annotation_sessions other_s
                      ON other_s.id = other_sm.session_id
                    WHERE other_sm.user_id = u.id
                      AND other_sm.session_id <> ?
                      AND other_s.status <> 'CLOSED'
                )
                """, sessionId, sessionId);
    }
    public List<Map<String,Object>> tasks() { return tasks(null,null,null,null,null); }
    public List<Map<String,Object>> tasks(String type, String status, Long sessionId, String due, String search) {
        var a=actor(); if (a.role().equals("MANAGER")) requirePermission(a, "TASKS", "READ");
        // The manual dashboard needs the last recorded activity for each assigned task.
        // Aggregate before joining so the task list still contains one row per task.
        boolean includeManualActivity = Set.of("MANUAL_LABELER","AI_LABELER").contains(a.role()) && type != null;
        String activityColumn = includeManualActivity
                ? ", s.created_at AS session_created_at, GREATEST(activity.last_at, sections.last_at, draft.updated_at, decision.reviewed_at) AS last_activity_at, " +
                  "(COALESCE(activity.saved,FALSE) OR EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(draft.labels)='array' THEN draft.labels ELSE '[]'::jsonb END) e WHERE COALESCE(NULLIF(btrim(e->>'labelValue'),''),NULLIF(btrim(e->>'sourceLabel'),'')) IS NOT NULL) OR EXISTS (SELECT 1 FROM annotations saved_label WHERE saved_label.task_id=t.id)) AS has_saved_work, " +
                  "CASE WHEN decision.decision='REJECTED' THEN decision.feedback END AS rejection_reason " : "";
        String activityJoins = includeManualActivity ? """
                LEFT JOIN (
                    SELECT resource_id, MAX(created_at) AS last_at,
                           BOOL_OR(action IN ('SAVE_RESULT_DRAFT','SAVE_LABELS')) AS saved
                    FROM audit_logs WHERE resource_type='TASK' AND action<>'CREATE'
                    GROUP BY resource_id
                ) activity ON activity.resource_id=t.id
                LEFT JOIN (
                    SELECT task_id, MAX(updated_at) AS last_at
                    FROM task_section_progress GROUP BY task_id
                ) sections ON sections.task_id=t.id
                LEFT JOIN manual_result_drafts draft ON draft.task_id=t.id AND draft.user_id=t.assigned_to
                LEFT JOIN review_decisions decision ON decision.task_id=t.id
                """ : "";
        StringBuilder sql=new StringBuilder("SELECT t.*,t.id AS task_id,d.title AS document_title,u.username AS assignee,u.role AS assignee_role,s.name AS session_name, " +
                "s.started_at AS session_started_at, s.status AS session_status, " +
                "(SELECT count(*) FROM ai_labeler_results ar WHERE ar.task_id=t.id) AS result_count " + activityColumn +
                "FROM annotation_tasks t JOIN documents d ON d.id=t.document_id LEFT JOIN users u ON u.id=t.assigned_to " +
                "LEFT JOIN annotation_sessions s ON s.id=t.session_id " + activityJoins + " WHERE "+taskScope(a));
        var args=new ArrayList<Object>();
        if(type!=null&&!type.isBlank()) { valid(Set.of("AI","MANUAL").contains(type.toUpperCase()),"Invalid task type"); sql.append(" AND t.task_type=?"); args.add(type.toUpperCase()); }
        if(status!=null&&!status.isBlank()) { sql.append(" AND t.status=?"); args.add(status.toUpperCase()); }
        if(sessionId!=null) { sql.append(" AND t.session_id=?"); args.add(sessionId); }
        if("OVERDUE".equalsIgnoreCase(due)) sql.append(" AND t.due_at IS NOT NULL AND t.due_at < CURRENT_TIMESTAMP AND t.status NOT IN ('APPROVED','REJECTED')");
        if("UPCOMING".equalsIgnoreCase(due)) sql.append(" AND (t.due_at IS NULL OR t.due_at >= CURRENT_TIMESTAMP)");
        if(search!=null&&!search.isBlank()) { sql.append(" AND (LOWER(d.title) LIKE LOWER(?) OR LOWER(d.original_name) LIKE LOWER(?))"); String q="%"+search.trim()+"%"; args.add(q);args.add(q); }
        sql.append(" ORDER BY t.due_at NULLS LAST, t.id DESC");
        return db.queryForList(sql.toString(),args.toArray());
    }
    public Map<String,Object> task(long taskId) {
        var a=actor(); if (a.role().equals("MANAGER")) requirePermission(a, "TASKS", "READ");
        var t=one("SELECT t.*,d.title AS document_title,s.status AS session_status FROM annotation_tasks t JOIN documents d ON d.id=t.document_id LEFT JOIN annotation_sessions s ON s.id=t.session_id WHERE t.id=?",taskId);
        if(!canReadTask(a,taskId)) throw error(HttpStatus.FORBIDDEN,"You are not assigned to this task");
        t.put("labels",db.queryForList("SELECT * FROM annotations WHERE task_id=? ORDER BY id",taskId));
        if (a.role().equals("AI_LABELER") && "AI".equals(t.get("task_type"))) {
            var jobs=db.queryForList("SELECT status,error_message FROM ai_extraction_jobs WHERE task_id=? ORDER BY created_at DESC LIMIT 1",taskId);
            if(!jobs.isEmpty()) t.put("ai_job",jobs.getFirst());
        }
        if (a.role().equals("MANUAL_LABELER") && "MANUAL".equals(t.get("task_type"))
                && Objects.equals(a.id(), nullableId(t,"assigned_to"))
                && Set.of("PENDING","IN_PROGRESS","REJECTED").contains(String.valueOf(t.get("status")))) {
            var drafts=db.queryForList("SELECT revision,labels::text AS labels FROM manual_result_drafts WHERE task_id=? AND user_id=?",taskId,a.id());
            if (!drafts.isEmpty()) {
                var draft=new LinkedHashMap<String,Object>();
                draft.put("revision",drafts.getFirst().get("revision"));
                draft.put("labels",readJson(drafts.getFirst().get("labels"),List.class,List.of()));
                t.put("manual_draft",draft);
            }
        }
        if (draftFiles != null && Set.of("AI_LABELER", "MANUAL_LABELER").contains(a.role())
                && Objects.equals(a.id(), nullableId(t,"assigned_to"))
                && Set.of("PENDING","IN_PROGRESS","REJECTED").contains(String.valueOf(t.get("status")))) {
            var draft = draftFiles.read(taskId, a.id());
            if (draft == null && t.containsKey("manual_draft")) {
                draft = (Map<String,Object>) t.get("manual_draft");
            }
            if (draft != null) t.put("result_draft", draft);
        }
        t.put("reviews",db.queryForList("SELECT r.*,u.username AS reviewer FROM review_decisions r JOIN users u ON u.id=r.reviewed_by WHERE task_id=?",taskId));
        if (a.role().equals("MANUAL_LABELER") && "MANUAL".equals(t.get("task_type"))
                && "AI_ASSISTED".equals(t.get("assistance_mode")) && t.get("session_id") != null) {
            var jobs = db.queryForList("""
                    SELECT status,result_labels::text AS labels FROM manual_session_ai_jobs
                    WHERE session_id=? AND document_id=?
                    """, t.get("session_id"), t.get("document_id"));
            {
                var job = jobs.isEmpty() ? Map.<String,Object>of("status", "MISSING") : jobs.getFirst();
                var seed = new LinkedHashMap<String,Object>();
                seed.put("status", job.get("status"));
                seed.put("labels", "COMPLETED".equals(job.get("status"))
                        ? readJson(job.get("labels"), List.class, List.of()) : List.of());
                t.put("manual_ai", seed);
            }
        }
        return t;
    }

    public List<Map<String,Object>> manualSessionAiJobs(long sessionId) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a,"SESSIONS","READ");
        var session=one("SELECT * FROM annotation_sessions WHERE id=?",sessionId);
        owns(a,session,"created_by");
        valid("MANUAL".equals(session.get("session_type")),"This session is not manual");
        return db.queryForList("""
                SELECT j.document_id,d.title AS document_title,j.status,j.attempt_count,j.error_message,
                    EXISTS (SELECT 1 FROM annotation_tasks t WHERE t.session_id=j.session_id
                        AND t.document_id=j.document_id AND t.task_type='MANUAL'
                        AND t.assistance_mode='NONE') AS manual_override
                FROM manual_session_ai_jobs j JOIN documents d ON d.id=j.document_id
                WHERE j.session_id=? ORDER BY d.title,j.document_id
                """,sessionId);
    }

    public void retryManualSessionAi(long sessionId,long documentId) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a,"SESSIONS","EXECUTE");
        var session=ownSession(a,sessionId);
        valid("MANUAL".equals(session.get("session_type")),"This session is not manual");
        state(!"CLOSED".equals(session.get("status")),"This session is closed");
        int changed=db.update("""
                UPDATE manual_session_ai_jobs SET status='PENDING',attempt_count=0,
                    next_attempt_at=CURRENT_TIMESTAMP,started_at=NULL,finished_at=NULL,error_message=NULL
                WHERE session_id=? AND document_id=? AND status='FAILED'
                  AND EXISTS (SELECT 1 FROM annotation_tasks t WHERE t.session_id=manual_session_ai_jobs.session_id
                    AND t.document_id=manual_session_ai_jobs.document_id AND t.assistance_mode='AI_ASSISTED')
                """,sessionId,documentId);
        state(changed==1,"Only failed documents can be retried");
        audit(a,"RETRY_MANUAL_AI","SESSION",sessionId);
    }

    public void switchManualSessionToHuman(long sessionId, long documentId, String reason) {
        var a=actor(); require(a,"MANAGER"); requirePermission(a,"SESSIONS","EXECUTE");
        valid(reason != null && !reason.isBlank() && reason.length() <= 500,"A reason of at most 500 characters is required");
        var session=ownSession(a,sessionId);
        valid("MANUAL".equals(session.get("session_type")),"This session is not manual");
        state(!"CLOSED".equals(session.get("status")),"This session is closed");
        var job=one("SELECT status FROM manual_session_ai_jobs WHERE session_id=? AND document_id=? FOR UPDATE",sessionId,documentId);
        state("FAILED".equals(job.get("status")),"Only failed documents can be switched to manual");
        var tasks=db.queryForList("SELECT id,status,assistance_mode FROM annotation_tasks WHERE session_id=? AND document_id=? AND task_type='MANUAL' FOR UPDATE",sessionId,documentId);
        state(!tasks.isEmpty() && tasks.stream().allMatch(t -> "AI_ASSISTED".equals(t.get("assistance_mode"))
                && "PENDING".equals(t.get("status"))),"Only pending AI-assisted tasks can be switched");
        db.update("UPDATE annotation_tasks SET assistance_mode='NONE' WHERE session_id=? AND document_id=? AND task_type='MANUAL'",sessionId,documentId);
        audit(a,"SWITCH_TO_MANUAL","SESSION",sessionId,"Document " + documentId + ": " + reason.trim());
    }
    public List<Map<String,Object>> sessionAiJobs(long sessionId) {
        var a=actor();require(a,"MANAGER");requirePermission(a,"SESSIONS","READ");
        var session=ownSession(a,sessionId);
        if("MANUAL".equals(session.get("session_type"))) return manualSessionAiJobs(sessionId);
        return db.queryForList("""
                SELECT t.document_id,d.title AS document_title,j.status,j.attempt_count,j.error_message
                FROM ai_extraction_jobs j JOIN annotation_tasks t ON t.id=j.task_id
                JOIN documents d ON d.id=t.document_id WHERE t.session_id=? ORDER BY d.title,j.created_at DESC
                """,sessionId);
    }
    public void retrySessionAi(long sessionId,long documentId) {
        var a=actor();require(a,"MANAGER");requirePermission(a,"SESSIONS","EXECUTE");
        var session=ownSession(a,sessionId);
        if("MANUAL".equals(session.get("session_type"))){retryManualSessionAi(sessionId,documentId);return;}
        state(!"CLOSED".equals(session.get("status")),"This session is closed");
        int changed=db.update("""
                UPDATE ai_extraction_jobs j SET status='PENDING',attempt_count=0,next_attempt_at=CURRENT_TIMESTAMP,
                    started_at=NULL,finished_at=NULL,error_message=NULL
                FROM annotation_tasks t WHERE j.task_id=t.id AND t.session_id=? AND t.document_id=?
                    AND j.status='FAILED' AND NOT EXISTS (
                        SELECT 1 FROM ai_extraction_jobs newer WHERE newer.task_id=j.task_id AND newer.created_at>j.created_at)
                """,sessionId,documentId);
        state(changed==1,"Only failed documents can be retried");
        audit(a,"RETRY_AI","SESSION",sessionId);
    }
    void lockAiTask(long taskId) {
        var task = one("SELECT session_id FROM annotation_tasks WHERE id=? FOR UPDATE", taskId);
        if (task.get("session_id") != null)
            one("SELECT id FROM annotation_sessions WHERE id=? FOR SHARE", task.get("session_id"));
    }
    public List<Map<String,Object>> aiResults(long taskId) {
        var a=actor();
        if (a.role().equals("MANAGER")) requirePermission(a, "TASKS", "READ");
        if (!canReadTask(a, taskId)) throw error(HttpStatus.FORBIDDEN, "You cannot view this task's results");
        return db.queryForList("""
                SELECT id, run_id, task_id, document_id, provider, model, indicator_name,
                       indicator_value, unit, source_page, source_label, confidence,
                       created_by_username, created_at
                FROM ai_labeler_results
                WHERE task_id=?
                UNION ALL
                SELECT id, run_id, task_id, document_id, provider, model, indicator_name,
                       indicator_value, unit, source_page, source_label, confidence,
                       created_by_username, created_at
                FROM manual_labeler_results
                WHERE task_id=?
                ORDER BY created_at DESC, id DESC
                """, taskId, taskId);
    }
    public Map<String,Object> latestManualResultsForAnalyst(long analystTaskId) {
        var a=actor();
        require(a,"RESULT_ANALYST");
        var analystTask=one("SELECT document_id,task_type FROM annotation_tasks WHERE id=?",analystTaskId);
        if (!"AI".equals(analystTask.get("task_type")) || !canReadTask(a,analystTaskId))
            throw error(HttpStatus.FORBIDDEN,"You cannot view manual results for this task");

        long documentId=id(analystTask,"document_id");
        var result=new LinkedHashMap<String,Object>();
        result.put("document_id",documentId);
        result.put("labels",List.of());
        var manualSessions=db.queryForList("""
                SELECT s.id AS session_id,s.name AS session_name,s.created_at AS session_created_at
                FROM annotation_sessions s
                WHERE s.session_type='MANUAL'
                  AND EXISTS (
                      SELECT 1 FROM annotation_tasks t
                      WHERE t.session_id=s.id AND t.document_id=? AND t.task_type='MANUAL'
                  )
                ORDER BY s.created_at DESC,s.id DESC
                LIMIT 1
                """,documentId);
        if (manualSessions.isEmpty()) {
            result.put("state","NO_SESSION");
            return result;
        }

        var latest=manualSessions.getFirst();
        long manualSessionId=id(latest,"session_id");
        var completedReviews=db.queryForList("""
                SELECT rc.id AS review_case_id,rc.completed_at
                FROM review_cases rc
                WHERE rc.document_id=? AND rc.status='COMPLETED'
                  AND EXISTS (
                      SELECT 1 FROM annotation_tasks t
                      WHERE t.id=rc.left_task_id AND t.session_id=?
                        AND t.document_id=? AND t.task_type='MANUAL'
                  )
                  AND EXISTS (
                      SELECT 1 FROM annotation_tasks t
                      WHERE t.id=rc.right_task_id AND t.session_id=?
                        AND t.document_id=? AND t.task_type='MANUAL'
                  )
                ORDER BY rc.completed_at DESC NULLS LAST,rc.created_at DESC,rc.id DESC
                LIMIT 1
                """,documentId,manualSessionId,documentId,manualSessionId,documentId);
        result.put("session_id",manualSessionId);
        result.put("session_name",latest.get("session_name"));
        result.put("session_created_at",latest.get("session_created_at"));
        if (completedReviews.isEmpty()) {
            result.put("state","NO_RESULTS");
            return result;
        }

        var completedReview=completedReviews.getFirst();
        long reviewCaseId=id(completedReview,"review_case_id");
        var labels=db.queryForList("""
                SELECT fd.id,fd.field_key,fd.field_name AS label_name,fd.final_value AS label_value,
                       COALESCE(fd.final_source_page,CASE fd.selected_source
                           WHEN 'LEFT' THEN fd.left_source_page
                           WHEN 'RIGHT' THEN fd.right_source_page
                           ELSE NULL
                       END) AS source_page,
                       NULL::numeric AS confidence,
                       CASE fd.selected_source
                           WHEN 'LEFT' THEN CASE WHEN fd.final_source_page IS NULL OR fd.final_source_page=fd.left_source_page THEN fd.left_source_bbox::text END
                           WHEN 'RIGHT' THEN CASE WHEN fd.final_source_page IS NULL OR fd.final_source_page=fd.right_source_page THEN fd.right_source_bbox::text END
                           ELSE NULL
                       END AS source_bbox
                FROM review_field_decisions fd
                WHERE fd.review_case_id=? AND fd.final_value IS NOT NULL AND btrim(fd.final_value)<>''
                ORDER BY fd.id
                """,reviewCaseId);
        result.put("state",labels.isEmpty()?"NO_RESULTS":"AVAILABLE");
        result.put("review_case_id",reviewCaseId);
        result.put("review_completed_at",completedReview.get("completed_at"));
        result.put("labels",labels);
        return result;
    }
    private void validAssignee(String type, Long sessionId, long userId) {
        var u=one("SELECT role,is_active FROM users WHERE id=? FOR SHARE",userId);
        valid(Boolean.TRUE.equals(u.get("is_active")) && Objects.equals(u.get("role"),type.equals("AI")?"AI_LABELER":"MANUAL_LABELER"),"The assignee must be active and have the correct labeling role");
        if(sessionId!=null) valid(count("SELECT count(*) FROM session_members WHERE session_id=? AND user_id=?",sessionId,userId)>0,"The assignee is not a member of this session");
    }
    public Map<String,Object> createTask(Task r) {
        var a=actor();require(a,"MANAGER");requirePermission(a, "TASKS", "WRITE");valid(Set.of("AI","MANUAL").contains(r.taskType()),"Invalid task type");
        owns(a,one("SELECT * FROM documents WHERE id=? FOR SHARE",r.documentId()),"uploaded_by");
        if(r.sessionId()!=null) {
            var s=ownSession(a,r.sessionId());state(!s.get("status").equals("CLOSED"),"This session is closed");
            valid(Objects.equals(s.get("session_type"), r.taskType()),"The task type does not match the session");
        }
        if(r.assignedTo()!=null) validAssignee(r.taskType(),r.sessionId(),r.assignedTo());
        String assistanceMode=r.taskType().equals("AI")?"AI_ASSISTED":normalizeAssistanceMode(r.assistanceMode());
        var t=one("INSERT INTO annotation_tasks(document_id,session_id,task_type,assigned_to,assigned_by,due_at,assistance_mode) VALUES (?,?,?,?,?,?,?) RETURNING *",r.documentId(),r.sessionId(),r.taskType(),r.assignedTo(),a.id(),r.dueAt(),assistanceMode);
        if ("MANUAL".equals(r.taskType()) && "AI_ASSISTED".equals(assistanceMode)) {
            db.update("INSERT INTO manual_session_ai_jobs(id,session_id,document_id) VALUES (?,?,?) ON CONFLICT (session_id,document_id) DO NOTHING",
                    UUID.randomUUID(),r.sessionId(),r.documentId());
        }
        audit(a,"CREATE","TASK",id(t,"id"));return t;
    }
    private static String normalizeAssistanceMode(String value) {
        String normalized=value==null||value.isBlank()?"NONE":value.trim().toUpperCase(Locale.ROOT);
        if(!Set.of("NONE","AI_ASSISTED").contains(normalized)) throw error(HttpStatus.BAD_REQUEST,"Assistance mode must be NONE or AI_ASSISTED");
        return normalized;
    }
    public void assign(long taskId,Assignment r) {
        var a=actor();require(a,"MANAGER");requirePermission(a, "TASKS", "WRITE");var t=one("SELECT * FROM annotation_tasks WHERE id=? FOR UPDATE",taskId);owns(a,t,"assigned_by");
        state(t.get("status").equals("PENDING"),"Only tasks that have not started can be reassigned");
        validAssignee((String)t.get("task_type"),nullableId(t,"session_id"),r.userId());
        db.update("UPDATE annotation_tasks SET assigned_to=? WHERE id=?",r.userId(),taskId);audit(a,"ASSIGN","TASK",taskId);
    }
    private Map<String,Object> writableTask(Actor a,long taskId) {
        require(a,"AI_LABELER","MANUAL_LABELER");var t=one("SELECT * FROM annotation_tasks WHERE id=? FOR UPDATE",taskId);owns(a,t,"assigned_to");
        valid(t.get("task_type").equals(a.role().equals("AI_LABELER")?"AI":"MANUAL"),"Your role does not match this task");
        if(t.get("session_id")!=null) {
            var s=one("SELECT status FROM annotation_sessions WHERE id=? FOR SHARE",t.get("session_id"));
            state(s.get("status").equals("ACTIVE"),"The session must be ACTIVE to start work");
            if ("MANUAL".equals(t.get("task_type")) && "AI_ASSISTED".equals(t.get("assistance_mode"))) {
                var jobs=db.queryForList("SELECT status FROM manual_session_ai_jobs WHERE session_id=? AND document_id=?",
                        t.get("session_id"),t.get("document_id"));
                state(!jobs.isEmpty() && "COMPLETED".equals(jobs.getFirst().get("status")),"AI results are not ready");
            } else if ("AI".equals(t.get("task_type"))) {
                var jobs=db.queryForList("SELECT status FROM ai_extraction_jobs WHERE task_id=? ORDER BY created_at DESC LIMIT 1",
                        taskId);
                if (!jobs.isEmpty()) state("COMPLETED".equals(jobs.getFirst().get("status")),"AI results are not ready");
            }
        }
        return t;
    }
    public void start(long taskId) {
        var a=actor();var t=writableTask(a,taskId);state(Set.of("PENDING","REJECTED").contains(t.get("status")),"This task cannot be started in its current status");
        db.update("UPDATE annotation_tasks SET status='IN_PROGRESS',completed_at=NULL WHERE id=?",taskId);audit(a,"START","TASK",taskId);
    }
    public Map<String,Object> saveManualDraft(long taskId,ManualDraft r) {
        var a=actor(); require(a,"MANUAL_LABELER");
        var task=writableTask(a,taskId);
        state(Set.of("PENDING","IN_PROGRESS","REJECTED").contains(String.valueOf(task.get("status"))),"This task is read-only");
        for(var label:r.labels()) {
            if(label.sourceBbox()!=null) valid(jsonValue(label.sourceBbox()).length()<=8192,"Invalid source region");
        }
        String labels=jsonValue(r.labels());
        valid(labels.length()<=2_000_000,"Draft is too large");
        var current=db.queryForList("SELECT revision FROM manual_result_drafts WHERE task_id=? AND user_id=?",taskId,a.id());
        long revision=current.isEmpty()?0:((Number)current.getFirst().get("revision")).longValue();
        state(revision==r.revision(),"This draft changed in another tab. Reopen the task before editing.");
        var audit=one("INSERT INTO audit_logs(actor_id,action,resource_type,resource_id) VALUES (?,'SAVE_MANUAL_DRAFT','TASK',?) RETURNING id,created_at",a.id(),taskId);
        long next=id(audit,"id");
        db.update("""
                INSERT INTO manual_result_drafts(task_id,user_id,revision,labels) VALUES (?,?,?,CAST(? AS jsonb))
                ON CONFLICT (task_id) DO UPDATE SET user_id=EXCLUDED.user_id,revision=EXCLUDED.revision,
                labels=EXCLUDED.labels,updated_at=CURRENT_TIMESTAMP
                """,taskId,a.id(),next,labels);
        var snapshot=new LinkedHashMap<String,Object>();
        snapshot.put("auditId",next);snapshot.put("taskId",taskId);snapshot.put("userId",a.id());
        snapshot.put("createdAt",String.valueOf(audit.get("created_at")));snapshot.put("labels",r.labels());
        db.update("INSERT INTO manual_result_history_outbox(audit_id,task_id,payload) VALUES (?,?,CAST(? AS jsonb))",next,taskId,jsonValue(snapshot));
        if (draftFiles != null) draftFiles.write(taskId,a.id(),next,r.labels());
        if (hasDraftContent(r)) markDraftInProgress(taskId, a);
        return Map.of("revision",next);
    }
    public Map<String,Object> saveResultDraft(long taskId,ManualDraft draft) {
        var a=actor();require(a,"AI_LABELER","MANUAL_LABELER");
        if (a.role().equals("MANUAL_LABELER")) return saveManualDraft(taskId,draft);
        var task=writableTask(a,taskId);
        state(Set.of("PENDING","IN_PROGRESS","REJECTED").contains(String.valueOf(task.get("status"))),"This task is read-only");
        for(var label:draft.labels()) {
            if(label.sourceBbox()!=null) valid(jsonValue(label.sourceBbox()).length()<=8192,"Invalid source region");
        }
        String labels=jsonValue(draft.labels());
        valid(labels.length()<=2_000_000,"Draft is too large");
        var current=draftFiles.read(taskId,a.id());
        long revision=current==null?0:((Number)current.get("revision")).longValue();
        state(revision==draft.revision(),"This draft changed in another tab. Reopen the task before editing.");
        long next=revision+1;
        draftFiles.write(taskId,a.id(),next,draft.labels());
        if (hasDraftContent(draft)) {
            audit(a,"SAVE_RESULT_DRAFT","TASK",taskId);
            markDraftInProgress(taskId, a);
        }
        return Map.of("revision",next);
    }

    private boolean hasDraftContent(ManualDraft draft) {
        return draft.labels().stream().anyMatch(label ->
                (label.labelValue()!=null && !label.labelValue().isBlank())
                || (label.sourceLabel()!=null && !label.sourceLabel().isBlank()));
    }

    private void markDraftInProgress(long taskId, Actor actor) {
        int changed=db.update("UPDATE annotation_tasks SET status='IN_PROGRESS' WHERE id=? AND status='PENDING'",taskId);
        if(changed>0) audit(actor,"START","TASK",taskId);
    }
    public void discardResultDraft(long taskId) {
        var a=actor();require(a,"AI_LABELER","MANUAL_LABELER");
        var task=writableTask(a,taskId);
        state(Set.of("PENDING","IN_PROGRESS","REJECTED").contains(String.valueOf(task.get("status"))),"This task is read-only");
        if (draftFiles != null) draftFiles.delete(taskId,a.id());
        if (a.role().equals("MANUAL_LABELER")) db.update("DELETE FROM manual_result_drafts WHERE task_id=? AND user_id=?",taskId,a.id());
    }
    public void labels(long taskId, Labels r) {
        var a=actor();var t=writableTask(a,taskId);state(t.get("status").equals("IN_PROGRESS"),"Start the task before saving labels");
        for(var label:r.labels()) {
            if(label.sourceBbox()!=null) valid(jsonValue(label.sourceBbox()).length()<=8192,"Invalid source region");
            if(Boolean.TRUE.equals(label.reviewed())) valid(label.labelValue()!=null&&!label.labelValue().isBlank(),"A confirmed value is required");
        }
        db.update("DELETE FROM annotations WHERE task_id=?",taskId);
        db.update("DELETE FROM task_section_progress WHERE task_id=? AND status<>'REVIEWED'",taskId);
        for(var l:r.labels()) {
            String key=fieldKey(l.labelName());
            db.update("INSERT INTO annotations(task_id,label_name,label_value,source_page,confidence,source_bbox,source_label,reviewed,created_by) VALUES (?,?,?,?,?,CAST(? AS jsonb),?,?,?)",
                    taskId,l.labelName().trim(),l.labelValue(),l.sourcePage(),l.confidence(),json(l.sourceBbox()),l.sourceLabel(),Boolean.TRUE.equals(l.reviewed()),a.id());
            db.update("""
                    INSERT INTO task_section_progress(task_id,field_key,field_name,status,started_at,saved_at)
                    VALUES (?,?,?,'SAVED',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
                    ON CONFLICT (task_id,field_key) DO UPDATE SET field_name=EXCLUDED.field_name,status='SAVED',
                    started_at=COALESCE(task_section_progress.started_at,CURRENT_TIMESTAMP),saved_at=CURRENT_TIMESTAMP
                    """,taskId,key,l.labelName().trim());
        }
        audit(a,"SAVE_LABELS","TASK",taskId);
        if(a.role().equals("MANUAL_LABELER")) db.update("DELETE FROM manual_result_drafts WHERE task_id=? AND user_id=?",taskId,a.id());
        if (draftFiles != null) draftFiles.delete(taskId,a.id());
    }
    public void submit(long taskId) {
        var a=actor();var t=writableTask(a,taskId);state(t.get("status").equals("IN_PROGRESS"),"The task is not in progress");
        state(count("SELECT count(*) FROM annotations WHERE task_id=?",taskId)>0,"Add at least one label before submitting");
        requireAllDone(labelerCompletion(a,nullableId(t,"session_id")),"The task cannot be submitted yet");
        db.update("UPDATE annotation_tasks SET status='SUBMITTED',completed_at=CURRENT_TIMESTAMP WHERE id=?",taskId);
        db.update("UPDATE task_section_progress SET status='SUBMITTED',submitted_at=CURRENT_TIMESTAMP WHERE task_id=?",taskId);
        audit(a,"SUBMIT","TASK",taskId);
    }

    public Map<String,Object> sectionState(long taskId,String requestedFieldKey,SectionState r) {
        var a=actor();var t=writableTask(a,taskId);
        state(Set.of("PENDING","REJECTED","IN_PROGRESS").contains(String.valueOf(t.get("status"))),"Sections cannot be updated in the current status");
        String key=fieldKey(requestedFieldKey);
        var row=one("""
                INSERT INTO task_section_progress(task_id,field_key,field_name,status,started_at)
                VALUES (?,?,?,'IN_PROGRESS',CURRENT_TIMESTAMP)
                ON CONFLICT (task_id,field_key) DO UPDATE SET status=CASE WHEN task_section_progress.status='NOT_STARTED' THEN 'IN_PROGRESS' ELSE task_section_progress.status END,
                started_at=COALESCE(task_section_progress.started_at,CURRENT_TIMESTAMP)
                RETURNING *
                """,taskId,key,requestedFieldKey.trim());
        return row;
    }
    public void review(long taskId, Review r) {
        var a=actor();require(a,"REVIEWER");valid(Set.of("APPROVED","REJECTED").contains(r.decision()),"Invalid decision");
        valid(!r.decision().equals("REJECTED") || (r.feedback()!=null && !r.feedback().isBlank()),"Feedback is required when rejecting");
        var t=one("SELECT * FROM annotation_tasks WHERE id=? FOR UPDATE",taskId);
        if(!canReadTask(a,taskId) || Objects.equals(a.id(),nullableId(t,"assigned_to"))) throw error(HttpStatus.FORBIDDEN,"You cannot review this task");
        state(t.get("status").equals("SUBMITTED"),"Only submitted results can be reviewed");
        if ("APPROVED".equals(r.decision()) && "MANUAL".equals(t.get("task_type")) && t.get("session_id") != null) {
            state(count("""
                    SELECT count(*) FROM annotation_tasks peer
                    WHERE peer.session_id=? AND peer.document_id=? AND peer.id<>?
                      AND peer.task_type='MANUAL' AND peer.assigned_to IS DISTINCT FROM ?
                    """, t.get("session_id"), t.get("document_id"), taskId, t.get("assigned_to")) == 0,
                    "Use the paired review case to approve this document");
        }
        db.update("INSERT INTO review_decisions(task_id,decision,feedback,reviewed_by) VALUES (?,?,?,?) ON CONFLICT (task_id) DO UPDATE SET decision=EXCLUDED.decision,feedback=EXCLUDED.feedback,reviewed_by=EXCLUDED.reviewed_by,reviewed_at=CURRENT_TIMESTAMP",taskId,r.decision(),r.feedback(),a.id());
        db.update("UPDATE annotation_tasks SET status=? WHERE id=?",r.decision(),taskId);audit(a,"REVIEW_"+r.decision(),"TASK",taskId);
    }

    private static String fieldKey(String value) {
        String key=value==null?"":value.trim().replaceAll("\\s+","_").toUpperCase(Locale.ROOT);
        if(key.isBlank()||key.length()>150) throw error(HttpStatus.BAD_REQUEST,"Invalid section name");
        return key;
    }
    private static String json(Map<String,Object> value) {
        if(value==null||value.isEmpty()) return null;
        try { return JSON.writeValueAsString(value); }
        catch(JsonProcessingException exception) { throw error(HttpStatus.BAD_REQUEST,"Invalid source region coordinates"); }
    }
    private static String jsonValue(Object value) {
        try { return JSON.writeValueAsString(value); }
        catch(JsonProcessingException exception) { throw error(HttpStatus.BAD_REQUEST,"Invalid JSON data"); }
    }
    private static <T> T readJson(Object value, Class<T> type, T fallback) {
        if (value == null) return fallback;
        try { return JSON.readValue(String.valueOf(value), type); }
        catch (JsonProcessingException exception) { return fallback; }
    }
    private Map<String,Object> accessibleReviewCase(Actor a,long reviewCaseId,boolean lock) {
        String suffix=lock?" FOR UPDATE OF rc":"";
        var row=one("""
                SELECT rc.*,d.title AS document_title,d.original_name,
                       lu.username AS left_assignee,ru.username AS right_assignee,
                       lt.task_type AS left_task_type,rt.task_type AS right_task_type,
                       lt.session_id AS left_session_id,rt.session_id AS right_session_id,
                       reviewer.username AS reviewer
                FROM review_cases rc
                JOIN documents d ON d.id=rc.document_id
                JOIN annotation_tasks lt ON lt.id=rc.left_task_id
                JOIN annotation_tasks rt ON rt.id=rc.right_task_id
                LEFT JOIN users lu ON lu.id=lt.assigned_to
                LEFT JOIN users ru ON ru.id=rt.assigned_to
                JOIN users reviewer ON reviewer.id=rc.assigned_to
                WHERE rc.id=?
                  AND lt.task_type='MANUAL' AND rt.task_type='MANUAL'
                  AND lt.session_id IS NOT NULL AND lt.session_id=rt.session_id
                  AND lu.role='MANUAL_LABELER' AND ru.role='MANUAL_LABELER'
                  AND EXISTS (SELECT 1 FROM session_members sm WHERE sm.session_id=lt.session_id AND sm.user_id=rc.assigned_to)
                """+suffix,reviewCaseId);
        boolean allowed=(a.role().equals("REVIEWER")&&Objects.equals(a.id(),nullableId(row,"assigned_to")))
                ||(a.role().equals("MANAGER")&&Objects.equals(a.id(),nullableId(row,"created_by")));
        if(!allowed) throw error(HttpStatus.FORBIDDEN,"You cannot access this review case");
        return row;
    }

    public Map<String,Object> startWorkTime(WorkTimeStart r) {
        var a=actor();require(a,"AI_LABELER","MANUAL_LABELER","REVIEWER");
        valid((r.taskId()!=null)^(r.reviewCaseId()!=null),"Select either taskId or reviewCaseId");
        if(r.taskId()!=null) {
            require(a,"AI_LABELER","MANUAL_LABELER");
            var task=one("SELECT assigned_to,status FROM annotation_tasks WHERE id=?",r.taskId());
            owns(a,task,"assigned_to");
            state(!Set.of("SUBMITTED","APPROVED").contains(String.valueOf(task.get("status"))),"The task is complete");
        } else {
            require(a,"REVIEWER");
            var review=accessibleReviewCase(a,r.reviewCaseId(),true);
            state(!"COMPLETED".equals(review.get("status")),"The review case is complete");
            if("PENDING".equals(review.get("status")))
                db.update("UPDATE review_cases SET status='IN_PROGRESS',started_at=COALESCE(started_at,CURRENT_TIMESTAMP) WHERE id=?",r.reviewCaseId());
        }
        var active=db.queryForList("SELECT * FROM work_time_entries WHERE user_id=? AND task_id IS NOT DISTINCT FROM ? AND review_case_id IS NOT DISTINCT FROM ? AND ended_at IS NULL FOR UPDATE",a.id(),r.taskId(),r.reviewCaseId());
        if(!active.isEmpty()) return active.getFirst();
        return one("INSERT INTO work_time_entries(task_id,review_case_id,user_id,role_snapshot) VALUES (?,?,?,?) RETURNING *",r.taskId(),r.reviewCaseId(),a.id(),a.role());
    }

    public Map<String,Object> heartbeat(long entryId) {
        var a=actor();require(a,"AI_LABELER","MANUAL_LABELER","REVIEWER");
        var entry=one("SELECT * FROM work_time_entries WHERE id=? FOR UPDATE",entryId);owns(a,entry,"user_id");
        state(entry.get("ended_at")==null,"This time entry has already ended");
        LocalDateTime last=toLocalDateTime(entry.get("last_heartbeat_at"));
        long delta=Math.max(0,Math.min(45,Duration.between(last,LocalDateTime.now()).getSeconds()));
        return one("UPDATE work_time_entries SET active_seconds=active_seconds+?,last_heartbeat_at=CURRENT_TIMESTAMP WHERE id=? RETURNING *",delta,entryId);
    }

    public Map<String,Object> stopWorkTime(long entryId,WorkTimeStop r) {
        var a=actor();require(a,"AI_LABELER","MANUAL_LABELER","REVIEWER");
        var entry=one("SELECT * FROM work_time_entries WHERE id=? FOR UPDATE",entryId);owns(a,entry,"user_id");
        if(entry.get("ended_at")!=null) return entry;
        LocalDateTime last=toLocalDateTime(entry.get("last_heartbeat_at"));
        long delta=Math.max(0,Math.min(45,Duration.between(last,LocalDateTime.now()).getSeconds()));
        return one("UPDATE work_time_entries SET active_seconds=active_seconds+?,last_heartbeat_at=CURRENT_TIMESTAMP,ended_at=CURRENT_TIMESTAMP,stop_reason=? WHERE id=? RETURNING *",delta,r.reason(),entryId);
    }

    public List<Map<String,Object>> reviewCases(String requestedStatus) {
        var a=actor();require(a,"MANAGER","REVIEWER");
        if(a.role().equals("MANAGER")) requirePermission(a,"TASKS","READ");
        String status=requestedStatus==null?null:requestedStatus.trim().toUpperCase(Locale.ROOT);
        if(status!=null&&!status.isBlank()) valid(Set.of("PENDING","IN_PROGRESS","COMPLETED").contains(status),"Invalid review case status");
        String owner=a.role().equals("MANAGER")?"rc.created_by=?":"rc.assigned_to=?";
        var args=new ArrayList<Object>();args.add(a.id());
        String filter="";
        if(status!=null&&!status.isBlank()){filter=" AND rc.status=?";args.add(status);}
        var rows = db.queryForList("""
                SELECT rc.*,d.title AS document_title,d.original_name,
                       lu.username AS left_assignee,ru.username AS right_assignee,
                       lt.task_type AS left_task_type,rt.task_type AS right_task_type,
                       reviewer.username AS reviewer,
                       (SELECT count(*) FROM review_field_decisions fd WHERE fd.review_case_id=rc.id AND fd.final_value IS NOT NULL) AS resolved_fields
                FROM review_cases rc
                JOIN documents d ON d.id=rc.document_id
                JOIN annotation_tasks lt ON lt.id=rc.left_task_id
                JOIN annotation_tasks rt ON rt.id=rc.right_task_id
                LEFT JOIN users lu ON lu.id=lt.assigned_to
                LEFT JOIN users ru ON ru.id=rt.assigned_to
                JOIN users reviewer ON reviewer.id=rc.assigned_to
                """+" WHERE "+owner+filter+
                " AND lt.task_type='MANUAL' AND rt.task_type='MANUAL'"+
                " AND lt.session_id IS NOT NULL AND lt.session_id=rt.session_id"+
                " AND lu.role='MANUAL_LABELER' AND ru.role='MANUAL_LABELER'"+
                " AND EXISTS (SELECT 1 FROM session_members sm WHERE sm.session_id=lt.session_id AND sm.user_id=rc.assigned_to)"+
                " ORDER BY rc.due_at NULLS LAST,rc.id DESC",args.toArray());
        if (a.role().equals("REVIEWER") && (status == null || status.isBlank())) {
            var assigned = db.queryForList("""
                    SELECT t.id,t.session_id,t.document_id,t.status,d.title AS document_title,
                           u.username AS assignee
                    FROM annotation_tasks t
                    JOIN documents d ON d.id=t.document_id
                    JOIN users u ON u.id=t.assigned_to
                    WHERE t.task_type='MANUAL'
                      AND u.role='MANUAL_LABELER'
                      AND t.status IN ('SUBMITTED','APPROVED')
                      AND EXISTS (SELECT 1 FROM session_members sm WHERE sm.session_id=t.session_id AND sm.user_id=? )
                    ORDER BY t.session_id,t.document_id,t.id
                    """, a.id());
            var groups = new LinkedHashMap<String,List<Map<String,Object>>>();
            for (var task : assigned) groups.computeIfAbsent(String.valueOf(task.get("session_id"))+":"+task.get("document_id"), key -> new ArrayList<>()).add(task);
            var existingPairs = rows.stream().map(row -> String.valueOf(row.get("left_task_id"))+":"+row.get("right_task_id")).collect(Collectors.toSet());
            for (var group : groups.values()) if (group.size() >= 2) {
                var left = group.get(0); var right = group.get(1);
                String pair = String.valueOf(left.get("id"))+":"+right.get("id");
                String reverse = String.valueOf(right.get("id"))+":"+left.get("id");
                if (existingPairs.contains(pair) || existingPairs.contains(reverse)) continue;
                var synthetic = new LinkedHashMap<String,Object>();
                synthetic.put("id", -Math.abs(((Number)left.get("id")).longValue()));
                synthetic.put("left_task_id", left.get("id")); synthetic.put("right_task_id", right.get("id"));
                synthetic.put("document_id", left.get("document_id")); synthetic.put("document_title", left.get("document_title"));
                synthetic.put("left_assignee", left.get("assignee")); synthetic.put("right_assignee", right.get("assignee"));
                synthetic.put("status", "PENDING"); synthetic.put("resolved_fields", 0);
                rows.add(synthetic);
            }
        }
        return rows;
    }

    public Map<String,Object> createReviewCase(ReviewCaseCreate r) {
        var a=actor();require(a,"MANAGER");requirePermission(a,"TASKS","WRITE");
        valid(!r.leftTaskId().equals(r.rightTaskId()),"The two review sources must be different tasks");
        var left=one("SELECT * FROM annotation_tasks WHERE id=? FOR SHARE",r.leftTaskId());
        var right=one("SELECT * FROM annotation_tasks WHERE id=? FOR SHARE",r.rightTaskId());
        owns(a,left,"assigned_by");owns(a,right,"assigned_by");
        valid(Objects.equals(nullableId(left,"document_id"),nullableId(right,"document_id")),"Both tasks must belong to the same document");
        valid("MANUAL".equals(left.get("task_type")) && "MANUAL".equals(right.get("task_type")),"Review cases can only be created from Manual tasks");
        Long leftSession=nullableId(left,"session_id"), rightSession=nullableId(right,"session_id");
        valid(leftSession!=null && Objects.equals(leftSession,rightSession),"Both tasks must belong to the same Manual session");
        valid(!Objects.equals(nullableId(left,"assigned_to"),nullableId(right,"assigned_to")),"The two review sources must be submitted by different Manual Labelers");
        valid(count("SELECT count(*) FROM session_members sm JOIN users u ON u.id=sm.user_id WHERE sm.session_id=? AND u.role='MANUAL_LABELER'",leftSession)==2,
                "The Manual session must have exactly two Manual Labelers");
        valid(count("SELECT count(*) FROM session_members sm JOIN users u ON u.id=sm.user_id WHERE sm.session_id=? AND u.role='REVIEWER' AND sm.user_id=?",leftSession,r.assignedTo())==1,
                "The Reviewer must be assigned to the same Manual session");
        valid(count("SELECT count(*) FROM session_members WHERE session_id=? AND user_id IN (?,?)",leftSession,nullableId(left,"assigned_to"),nullableId(right,"assigned_to"))==2,
                "Both review sources must be Manual Labelers in the session");
        state(Set.of("SUBMITTED","APPROVED").contains(String.valueOf(left.get("status")))&&Set.of("SUBMITTED","APPROVED").contains(String.valueOf(right.get("status"))),"Both tasks must be submitted before creating a review case");
        var reviewer=one("SELECT role,is_active FROM users WHERE id=?",r.assignedTo());
        valid("REVIEWER".equals(reviewer.get("role"))&&Boolean.TRUE.equals(reviewer.get("is_active")),"The assignee must be an active Reviewer");
        var row=one("INSERT INTO review_cases(document_id,left_task_id,right_task_id,assigned_to,created_by,due_at) VALUES (?,?,?,?,?,?) RETURNING *",nullableId(left,"document_id"),r.leftTaskId(),r.rightTaskId(),r.assignedTo(),a.id(),r.dueAt());
        audit(a,"CREATE","REVIEW_CASE",id(row,"id"));return row;
    }

    public Map<String,Object> reviewCase(long reviewCaseId) {
        var a=actor();require(a,"MANAGER","REVIEWER");
        valid(reviewCaseId!=0 && reviewCaseId!=Long.MIN_VALUE,"Invalid review case ID");
        if (reviewCaseId < 0) return directReviewComparison(a, -reviewCaseId);
        var review=accessibleReviewCase(a,reviewCaseId,false);
        long leftId=nullableId(review,"left_task_id"),rightId=nullableId(review,"right_task_id");
        var left=annotationMap(leftId);var right=annotationMap(rightId);
        var decisions=new HashMap<String,Map<String,Object>>();
        for(var row:db.queryForList("SELECT * FROM review_field_decisions WHERE review_case_id=? ORDER BY id",reviewCaseId)) decisions.put(String.valueOf(row.get("field_key")),row);
        var keys=new TreeSet<String>();keys.addAll(left.keySet());keys.addAll(right.keySet());
        var fields=new ArrayList<Map<String,Object>>();
        for(String key:keys) fields.add(comparisonField(key,left.get(key),right.get(key),decisions.get(key)));
        review.put("fields",fields);
        review.put("history",db.queryForList("SELECT fd.*,u.username AS reviewer FROM review_field_decisions fd LEFT JOIN users u ON u.id=fd.reviewed_by WHERE fd.review_case_id=? ORDER BY fd.reviewed_at DESC NULLS LAST,fd.id DESC",reviewCaseId));
        return review;
    }

    private Map<String,Object> directReviewComparison(Actor a, long taskId) {
        var task = one("SELECT t.*,d.title AS document_title,u.username AS assignee FROM annotation_tasks t JOIN documents d ON d.id=t.document_id JOIN users u ON u.id=t.assigned_to WHERE t.id=?", taskId);
        valid(canReadTask(a, taskId), "You cannot view this task");
        var pair = one("""
                SELECT t.*,d.title AS document_title,u.username AS assignee
                FROM annotation_tasks t JOIN documents d ON d.id=t.document_id JOIN users u ON u.id=t.assigned_to
                WHERE t.task_type='MANUAL' AND t.session_id=? AND t.document_id=? AND t.id<>?
                  AND t.status IN ('SUBMITTED','APPROVED')
                ORDER BY t.id LIMIT 1
                """, task.get("session_id"), task.get("document_id"), taskId);
        var leftId = taskId; var rightId = id(pair,"id");
        var existing = existingReviewPair(leftId, rightId);
        if (!existing.isEmpty()) return reviewCase(id(existing.getFirst(), "id"));
        var left = annotationMap(leftId); var right = annotationMap(rightId);
        var keys = new TreeSet<String>(); keys.addAll(left.keySet()); keys.addAll(right.keySet());
        var fields = new ArrayList<Map<String,Object>>();
        for (String key : keys) fields.add(comparisonField(key,left.get(key),right.get(key),null));
        var review = new LinkedHashMap<String,Object>();
        review.put("id", -Math.abs(taskId)); review.put("left_task_id", leftId); review.put("right_task_id", rightId);
        review.put("document_id", task.get("document_id")); review.put("document_title", task.get("document_title"));
        review.put("left_assignee", task.get("assignee")); review.put("right_assignee", pair.get("assignee"));
        review.put("left_status", task.get("status")); review.put("right_status", pair.get("status"));
        review.put("status", "PENDING"); review.put("fields", fields); review.put("history", List.of());
        return review;
    }

    private List<Map<String,Object>> existingReviewPair(long leftId,long rightId) {
        return db.queryForList("""
                SELECT id,left_task_id,right_task_id FROM review_cases
                WHERE (left_task_id=? AND right_task_id=?) OR (left_task_id=? AND right_task_id=?)
                ORDER BY CASE WHEN status='COMPLETED' THEN 1 ELSE 0 END,id DESC LIMIT 1
                """,leftId,rightId,rightId,leftId);
    }

    /** Materialize a session's assigned comparison only during an explicit field write. */
    private Map<String,Object> assignedSessionReviewCase(Actor a,long taskId) {
        var requested=one("SELECT session_id,document_id,task_type FROM annotation_tasks WHERE id=?",taskId);
        Long sessionId=nullableId(requested,"session_id");
        valid(sessionId!=null && "MANUAL".equals(requested.get("task_type")),"Only a manual session comparison can be saved");
        // Session membership changes use the same parent-row lock.
        var session=one("""
                SELECT s.*,creator.role AS creator_role FROM annotation_sessions s
                JOIN users creator ON creator.id=s.created_by WHERE s.id=? FOR UPDATE OF s
                """,sessionId);
        if(count("SELECT count(*) FROM session_members WHERE session_id=? AND user_id=?",sessionId,a.id())!=1)
            throw error(HttpStatus.FORBIDDEN,"You are not assigned to review this session");
        valid("MANUAL".equals(session.get("session_type")) && "MANAGER".equals(session.get("creator_role")),"This session cannot create a review case");
        var sources=db.queryForList("""
                SELECT t.*,u.role AS assignee_role FROM annotation_tasks t
                JOIN users u ON u.id=t.assigned_to
                WHERE t.session_id=? AND t.document_id=? AND t.task_type='MANUAL'
                ORDER BY t.id FOR SHARE OF t
                """,sessionId,requested.get("document_id"));
        state(sources.size()==2 && sources.stream().anyMatch(t->id(t,"id")==taskId),"The comparison needs two manual source tasks");
        var left=sources.stream().filter(t->id(t,"id")==taskId).findFirst().orElseThrow();
        var right=sources.stream().filter(t->id(t,"id")!=taskId).findFirst().orElseThrow();
        long rightId=id(right,"id");
        valid(sources.stream().allMatch(t->"MANUAL_LABELER".equals(t.get("assignee_role")))
                && !Objects.equals(left.get("assigned_to"),right.get("assigned_to")),"The sources must belong to two different manual labelers");
        state(sources.stream().allMatch(t->Set.of("SUBMITTED","APPROVED").contains(String.valueOf(t.get("status")))),"Both manual tasks must be submitted before saving a review");
        valid(sources.stream().allMatch(t->Objects.equals(nullableId(t,"assigned_by"),nullableId(session,"created_by"))),"The source tasks must belong to the session manager");
        valid(count("SELECT count(*) FROM session_members sm JOIN users u ON u.id=sm.user_id WHERE sm.session_id=? AND u.role='MANUAL_LABELER'",sessionId)==2
                && count("SELECT count(*) FROM session_members WHERE session_id=? AND user_id IN (?,?)",sessionId,left.get("assigned_to"),right.get("assigned_to"))==2,"The source labelers must be assigned to this session");
        var existing=existingReviewPair(taskId,rightId);
        if(!existing.isEmpty()) return accessibleReviewCase(a,id(existing.getFirst(),"id"),true);
        valid(session.get("due_at")!=null,"The session needs a review deadline before it can be saved");
        var inserted=db.queryForList("""
                INSERT INTO review_cases(document_id,left_task_id,right_task_id,assigned_to,created_by,due_at)
                VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING *
                """,requested.get("document_id"),taskId,rightId,a.id(),session.get("created_by"),session.get("due_at"));
        // The existing pair index also handles a concurrent manager-created case.
        if(inserted.isEmpty()) {
            existing=existingReviewPair(taskId,rightId);
            state(!existing.isEmpty(),"The review assignment changed. Please try saving again");
            return accessibleReviewCase(a,id(existing.getFirst(),"id"),true);
        }
        long caseId=id(inserted.getFirst(),"id");
        audit(a,"CREATE","REVIEW_CASE",caseId);
        return accessibleReviewCase(a,caseId,true);
    }

    private Map<String,Map<String,Object>> annotationMap(long taskId) {
        var result=new LinkedHashMap<String,Map<String,Object>>();
        for(var row:db.queryForList("""
                SELECT n.id,n.label_name,n.label_value,n.source_page,n.confidence,n.source_bbox::text AS source_bbox
                FROM annotations n
                JOIN annotation_tasks t ON t.id=n.task_id
                JOIN users u ON u.id=t.assigned_to
                WHERE n.task_id=? AND t.task_type='MANUAL'
                  AND u.role='MANUAL_LABELER' AND n.created_by=t.assigned_to
                ORDER BY n.id
                """,taskId)) result.put(fieldKey(String.valueOf(row.get("label_name"))),row);
        return result;
    }
    private Map<String,Object> comparisonField(String key,Map<String,Object> left,Map<String,Object> right,Map<String,Object> decision) {
        String leftValue=left==null?null:(String)left.get("label_value"),rightValue=right==null?null:(String)right.get("label_value");
        String type=comparisonType(leftValue,rightValue);
        var field=new LinkedHashMap<String,Object>();
        field.put("fieldKey",key);field.put("fieldName",left!=null?left.get("label_name"):right.get("label_name"));field.put("comparisonType",type);
        field.put("left",left);field.put("right",right);
        if(decision!=null){field.put("finalValue",decision.get("final_value"));field.put("finalSourcePage",decision.get("final_source_page"));field.put("selectedSource",decision.get("selected_source"));field.put("feedback",decision.get("feedback"));}
        else if("EXACT".equals(type)){field.put("finalValue",leftValue);field.put("selectedSource","AUTO");}
        return field;
    }
    private static String comparisonType(String left,String right) {
        if(left==null||right==null) return "MISSING";
        String a=normalizeValue(left),b=normalizeValue(right);
        if(a.equals(b)) return "EXACT";
        return canonicalValue(a).equals(canonicalValue(b))?"FORMAT_ONLY":"VALUE_DIFFERENT";
    }
    private static String normalizeValue(String value) { return value.trim().replaceAll("\\s+"," ").toLowerCase(Locale.ROOT); }
    private static String canonicalValue(String value) {
        String grouped=value.replaceAll("(?<=\\d)[.,](?=\\d{3}(?:\\D|$))","");
        return grouped.replace(',','.').replaceAll("[.!?]+$","");
    }

    public Map<String,Object> saveReviewField(long reviewCaseId,String requestedFieldKey,ReviewFieldDecision r) {
        var a=actor();require(a,"REVIEWER");
        valid(reviewCaseId!=0 && reviewCaseId!=Long.MIN_VALUE,"Invalid review case ID");
        long sourceTaskId=reviewCaseId<0?-reviewCaseId:0;
        var review=sourceTaskId>0?assignedSessionReviewCase(a,sourceTaskId):accessibleReviewCase(a,reviewCaseId,true);
        reviewCaseId=id(review,"id");
        String selectedSource=r.selectedSource();
        if(sourceTaskId>0 && sourceTaskId!=id(review,"left_task_id"))
            selectedSource="LEFT".equals(selectedSource)?"RIGHT":"RIGHT".equals(selectedSource)?"LEFT":selectedSource;
        state(!"COMPLETED".equals(review.get("status")),"The review case is complete");
        String key=fieldKey(requestedFieldKey);
        var left=annotationMap(nullableId(review,"left_task_id"));var right=annotationMap(nullableId(review,"right_task_id"));
        valid(left.containsKey(key)||right.containsKey(key),"The section is missing from both source results");
        var l=left.get(key);var rr=right.get(key);String type=comparisonType(l==null?null:(String)l.get("label_value"),rr==null?null:(String)rr.get("label_value"));
        String name=String.valueOf(l!=null?l.get("label_name"):rr.get("label_name"));
        var row=one("""
                INSERT INTO review_field_decisions(review_case_id,field_key,field_name,comparison_type,left_value,right_value,left_source_page,right_source_page,left_source_bbox,right_source_bbox,final_value,final_source_page,selected_source,feedback,reviewed_by,reviewed_at)
                VALUES (?,?,?,?,?,?,?,?,CAST(? AS jsonb),CAST(? AS jsonb),?,?,?,?,?,CURRENT_TIMESTAMP)
                ON CONFLICT (review_case_id,field_key) DO UPDATE SET field_name=EXCLUDED.field_name,comparison_type=EXCLUDED.comparison_type,left_value=EXCLUDED.left_value,right_value=EXCLUDED.right_value,left_source_page=EXCLUDED.left_source_page,right_source_page=EXCLUDED.right_source_page,left_source_bbox=EXCLUDED.left_source_bbox,right_source_bbox=EXCLUDED.right_source_bbox,final_value=EXCLUDED.final_value,final_source_page=EXCLUDED.final_source_page,selected_source=EXCLUDED.selected_source,feedback=EXCLUDED.feedback,reviewed_by=EXCLUDED.reviewed_by,reviewed_at=CURRENT_TIMESTAMP
                RETURNING *
                """,reviewCaseId,key,name,type,l==null?null:l.get("label_value"),rr==null?null:rr.get("label_value"),l==null?null:l.get("source_page"),rr==null?null:rr.get("source_page"),l==null?null:l.get("source_bbox"),rr==null?null:rr.get("source_bbox"),r.finalValue().trim(),r.finalSourcePage(),selectedSource,r.feedback(),a.id());
        db.update("UPDATE review_cases SET status='IN_PROGRESS',started_at=COALESCE(started_at,CURRENT_TIMESTAMP) WHERE id=?",reviewCaseId);
        audit(a,"RESOLVE_FIELD","REVIEW_CASE",reviewCaseId);return row;
    }

    public Map<String,Object> completeReviewCase(long reviewCaseId) {
        var a=actor();require(a,"REVIEWER");var review=accessibleReviewCase(a,reviewCaseId,true);
        state(!"COMPLETED".equals(review.get("status")),"The review case is complete");
        requireAllDone(reviewerCompletion(a, reviewCaseId),"The review cannot be approved yet");
        long leftId=nullableId(review,"left_task_id"),rightId=nullableId(review,"right_task_id");
        var left=annotationMap(leftId);var right=annotationMap(rightId);var keys=new TreeSet<String>();keys.addAll(left.keySet());keys.addAll(right.keySet());
        valid(!keys.isEmpty(),"The review case has no sections to review");
        for(String key:keys) {
            var l=left.get(key);var rr=right.get(key);String lv=l==null?null:(String)l.get("label_value"),rv=rr==null?null:(String)rr.get("label_value");
            if("EXACT".equals(comparisonType(lv,rv))&&count("SELECT count(*) FROM review_field_decisions WHERE review_case_id=? AND field_key=?",reviewCaseId,key)==0)
                db.update("INSERT INTO review_field_decisions(review_case_id,field_key,field_name,comparison_type,left_value,right_value,final_value,selected_source,reviewed_by,reviewed_at) VALUES (?,?,?,'EXACT',?,?,?,'LEFT',?,CURRENT_TIMESTAMP)",reviewCaseId,key,l.get("label_name"),lv,rv,lv,a.id());
        }
        state(count("SELECT count(*) FROM review_field_decisions WHERE review_case_id=? AND final_value IS NOT NULL AND btrim(final_value)<>''",reviewCaseId)==keys.size(),"Confirm a final value for every differing section");
        db.update("UPDATE review_cases SET status='COMPLETED',started_at=COALESCE(started_at,CURRENT_TIMESTAMP),completed_at=CURRENT_TIMESTAMP WHERE id=?",reviewCaseId);
        db.update("UPDATE annotation_tasks SET status='APPROVED' WHERE id IN (?,?) AND status='SUBMITTED'",leftId,rightId);
        db.update("UPDATE task_section_progress SET status='REVIEWED',reviewed_at=CURRENT_TIMESTAMP WHERE task_id IN (?,?)",leftId,rightId);
        audit(a,"COMPLETE","REVIEW_CASE",reviewCaseId);return reviewCase(reviewCaseId);
    }

    public Map<String,Object> sessionCompletion(Long sessionId) {
        return sessionCompletion(sessionId, null);
    }

    public Map<String,Object> sessionCompletion(Long sessionId, Long reviewCaseId) {
        var a=actor();
        if (reviewCaseId != null) require(a, "REVIEWER");
        return switch(a.role()) {
            case "AI_LABELER", "MANUAL_LABELER" -> labelerCompletion(a,sessionId);
            case "REVIEWER" -> reviewerCompletion(a, reviewCaseId);
            case "RESULT_ANALYST" -> analystCompletion(a,sessionId);
            default -> throw error(HttpStatus.FORBIDDEN,"This role cannot complete a session");
        };
    }

    private Map<String,Object> labelerCompletion(Actor a,Long sessionId) {
        var params=new ArrayList<Object>();params.add(a.id());
        String sessionFilter;
        if(sessionId==null) sessionFilter=" AND t.session_id IS NULL";
        else {sessionFilter=" AND t.session_id=?";params.add(sessionId);}
        var tasks=db.queryForList("""
                SELECT t.id,t.status,d.title AS document_title
                FROM annotation_tasks t JOIN documents d ON d.id=t.document_id
                WHERE t.assigned_to=?"""+sessionFilter+" ORDER BY t.id",params.toArray());
        var annotations = db.queryForList("""
                SELECT n.task_id,n.label_name,n.label_value,n.source_page
                FROM annotations n JOIN annotation_tasks t ON t.id=n.task_id
                WHERE t.assigned_to=?""" + sessionFilter + " ORDER BY n.id", params.toArray());
        var labelsByTask = new HashMap<Long, Map<String, Map<String,Object>>>();
        var aliases=ExtractionCriteria.aliases(ExtractionCriteria.read(criteriaFile));
        for(var row:annotations) {
            String name=String.valueOf(row.get("label_name"));
            String key=aliases.getOrDefault(ExtractionCriteria.normalize(name),fieldKey(name));
            labelsByTask.computeIfAbsent(id(row,"task_id"), ignored -> new HashMap<>())
                    .merge(key,row,(oldValue,newValue)->{
                        boolean oldComplete=oldValue.get("label_value")!=null&&!String.valueOf(oldValue.get("label_value")).isBlank()&&oldValue.get("source_page")!=null;
                        boolean newComplete=newValue.get("label_value")!=null&&!String.valueOf(newValue.get("label_value")).isBlank()&&newValue.get("source_page")!=null;
                        return oldComplete&&!newComplete?oldValue:newValue;
                    });
        }
        var documents=new ArrayList<Map<String,Object>>();
        for(var task:tasks) {
            long taskId=id(task,"id");
            var labels=labelsByTask.getOrDefault(taskId,Map.of());
            var missing=new ArrayList<String>();
            for(String required:REQUIRED_FINANCIAL_FIELDS) {
                var row=labels.get(required);
                if(row==null||row.get("label_value")==null||String.valueOf(row.get("label_value")).isBlank()) missing.add(required);
                else if(row.get("source_page")==null) missing.add(required+" (Source Page)");
            }
            String status=missing.isEmpty()?"done":labels.isEmpty()?"pending":"processing";
            documents.add(completionDocument(taskId,String.valueOf(task.get("document_title")),status,missing));
        }
        return completionResult(documents);
    }

    private Map<String,Object> reviewerCompletion(Actor a, Long requestedCaseId) {
        var documents=new ArrayList<Map<String,Object>>();
        var reviews = requestedCaseId == null ? reviewCases(null) : List.of(reviewCase(requestedCaseId));
        for(var summary:reviews) {
            long caseId=id(summary,"id");
            var detail=summary.containsKey("fields") ? summary : reviewCase(caseId);
            @SuppressWarnings("unchecked") var fields=(List<Map<String,Object>>)detail.getOrDefault("fields",List.of());
            var missing=new ArrayList<String>();int decided=0;
            for(var field:fields) {
                if(!"EXACT".equals(field.get("comparisonType"))) {
                    Object finalValue=field.get("finalValue"),selected=field.get("selectedSource");
                    if(finalValue==null||String.valueOf(finalValue).isBlank()||selected==null) missing.add(String.valueOf(field.get("fieldName")));
                    else decided++;
                }
            }
            String status=missing.isEmpty()?"done":decided>0||"IN_PROGRESS".equals(summary.get("status"))?"processing":"pending";
            var row=completionDocument(caseId,String.valueOf(summary.get("document_title")),status,missing);
            row.put("missingCount",missing.size());documents.add(row);
        }
        return completionResult(documents);
    }

    private Map<String,Object> analystCompletion(Actor a,Long sessionId) {
        var args=new ArrayList<Object>();String filter="";
        if(sessionId!=null){filter=" AND t.session_id=?";args.add(sessionId);}
        var tasks=db.queryForList("SELECT t.id,d.title AS document_title FROM annotation_tasks t JOIN documents d ON d.id=t.document_id WHERE ("+taskScope(a)+")"+filter+" ORDER BY t.id",args.toArray());
        var documents=new ArrayList<Map<String,Object>>();
        for(var task:tasks) {
            long taskId=id(task,"id");
            var runs=db.queryForList("""
                    SELECT run_id,max(created_at) AS created_at FROM ai_labeler_results
                    WHERE task_id=? GROUP BY run_id ORDER BY max(created_at) DESC LIMIT 2
                    """,taskId);
            var missing=new ArrayList<String>();int handled=0;
            if(runs.size()<2) missing.add("At least two AI runs are required for comparison");
            else {
                Object leftRun=runs.get(0).get("run_id"),rightRun=runs.get(1).get("run_id");
                var left=aiRunMap(taskId,leftRun);
                var right=aiRunMap(taskId,rightRun);
                var keys=new TreeSet<String>();keys.addAll(left.keySet());keys.addAll(right.keySet());
                var actions = new HashMap<String, Map<String,Object>>();
                for (var action : db.queryForList("SELECT field_key,note,redo_confirmed FROM result_analysis_actions WHERE task_id=?",taskId))
                    actions.put(String.valueOf(action.get("field_key")), action);
                for(String key:keys) {
                    var l=left.get(key);var r=right.get(key);
                    String lv=l==null||l.get("indicator_value")==null?null:String.valueOf(l.get("indicator_value"));
                    String rv=r==null||r.get("indicator_value")==null?null:String.valueOf(r.get("indicator_value"));
                    if("EXACT".equals(comparisonType(lv,rv))) continue;
                    var action = actions.get(key);
                    boolean done=action!=null&&((action.get("note")!=null&&!String.valueOf(action.get("note")).isBlank())||Boolean.TRUE.equals(action.get("redo_confirmed")));
                    if(done)handled++;else missing.add(key);
                }
            }
            String status=missing.isEmpty()?"done":handled>0?"processing":"pending";
            documents.add(completionDocument(taskId,String.valueOf(task.get("document_title")),status,missing));
        }
        return completionResult(documents);
    }

    private Map<String,Map<String,Object>> aiRunMap(long taskId,Object runId) {
        var result=new LinkedHashMap<String,Map<String,Object>>();
        for(var row:db.queryForList("SELECT indicator_name,indicator_value FROM ai_labeler_results WHERE task_id=? AND run_id=?",taskId,runId))
            result.put(fieldKey(String.valueOf(row.get("indicator_name"))),row);
        return result;
    }

    private Map<String,Object> completionDocument(long id,String name,String status,List<String> missing) {
        var row=new LinkedHashMap<String,Object>();row.put("id",id);row.put("name",name);row.put("status",status);row.put("missingDetail",missing);return row;
    }
    private Map<String,Object> completionResult(List<Map<String,Object>> documents) {
        var missingItems=new ArrayList<Map<String,Object>>();
        for(var document:documents) if(!"done".equals(document.get("status"))) {
            var item=new LinkedHashMap<String,Object>();item.put("id",document.get("id"));item.put("fileName",document.get("name"));item.put("detail",document.get("missingDetail"));missingItems.add(item);
        }
        var result=new LinkedHashMap<String,Object>();result.put("documents",documents);result.put("missingItems",missingItems);result.put("allDone",!documents.isEmpty()&&missingItems.isEmpty());return result;
    }
    private void requireAllDone(Map<String,Object> completion,String title) {
        if(Boolean.TRUE.equals(completion.get("allDone")))return;
        @SuppressWarnings("unchecked") var items=(List<Map<String,Object>>)completion.getOrDefault("missingItems",List.of());
        String detail=items.stream().map(item->item.get("fileName")+" — missing: "+item.get("detail")).reduce((a,b)->a+"; "+b).orElse("No valid files");
        throw error(HttpStatus.CONFLICT,title+". "+detail);
    }

    public Map<String,Object> saveAnalysisField(long taskId,String requestedFieldKey,AnalysisFieldAction request) {
        var a=actor();require(a,"RESULT_ANALYST");
        if (!canReadTask(a,taskId)) throw error(HttpStatus.FORBIDDEN,"You cannot analyze this task");
        String key=fieldKey(requestedFieldKey);
        valid((request.note()!=null&&!request.note().isBlank())||Boolean.TRUE.equals(request.redoConfirmed()),"Enter a note or confirm the redo result");
        if (Boolean.TRUE.equals(request.redoConfirmed())) {
            valid(request.redoRunId() != null && aiRunMap(taskId, request.redoRunId()).containsKey(key),
                    "The redo result must belong to this task and field");
        }
        var row=one("""
                INSERT INTO result_analysis_actions(task_id,field_key,note,redo_run_id,redo_confirmed,updated_by)
                VALUES (?,?,?,?,?,?)
                ON CONFLICT (task_id,field_key) DO UPDATE SET note=COALESCE(EXCLUDED.note,result_analysis_actions.note),redo_run_id=COALESCE(EXCLUDED.redo_run_id,result_analysis_actions.redo_run_id),redo_confirmed=EXCLUDED.redo_confirmed,updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP
                RETURNING *
                """,taskId,key,request.note(),request.redoRunId(),request.redoConfirmed(),a.id());
        audit(a,"RESOLVE_FIELD","RESULT_ANALYSIS",taskId);return row;
    }

    public Map<String,Object> completeAnalysis(Long sessionId) {
        var a=actor();require(a,"RESULT_ANALYST");var completion=analystCompletion(a,sessionId);requireAllDone(completion,"The analysis cannot be completed yet");
        var taskIds=new ArrayList<Long>();
        @SuppressWarnings("unchecked") var documents=(List<Map<String,Object>>)completion.get("documents");
        // AI tasks have no reviewer: the analyst's completion is their approval, which lets the session close.
        for(var document:documents) {
            var task=one("SELECT status FROM annotation_tasks WHERE id=? FOR UPDATE",document.get("id"));
            state(Set.of("SUBMITTED","APPROVED").contains(String.valueOf(task.get("status"))),
                    "The AI Labeler must submit \""+document.get("name")+"\" before the analysis can be completed");
        }
        for(var document:documents){long taskId=((Number)document.get("id")).longValue();taskIds.add(taskId);db.update("UPDATE annotation_tasks SET status='APPROVED' WHERE id=? AND status='SUBMITTED'",taskId);db.update("INSERT INTO result_analysis_completions(task_id,completed_by) VALUES (?,?) ON CONFLICT (task_id) DO UPDATE SET completed_by=EXCLUDED.completed_by,completed_at=CURRENT_TIMESTAMP",taskId,a.id());audit(a,"COMPLETE","RESULT_ANALYSIS",taskId);}
        var result=new LinkedHashMap<String,Object>();result.put("completedTaskIds",taskIds);result.put("completion",completion);return result;
    }
    private Map<String,Object> normalizeTerm(Map<String,Object> source) {
        var row = new LinkedHashMap<String,Object>(source);
        row.put("synonyms", readJson(source.get("synonyms"), List.class, List.of()));
        row.put("related_term_ids", readJson(source.get("related_term_ids"), List.class, List.of()));
        return row;
    }
    public List<Map<String,Object>> terms() { actor();return db.queryForList("SELECT id,term,definition,category,status,abbreviation,synonyms::text AS synonyms,related_term_ids::text AS related_term_ids,example_usage,created_by,created_at,updated_at FROM terminology_entries ORDER BY term").stream().map(this::normalizeTerm).toList(); }
    public Map<String,Object> saveTerm(Long termId,Term r) {
        var a=actor();require(a,"TERMINOLOGY");valid(Set.of("ACTIVE","INACTIVE").contains(r.status()),"Invalid terminology status");
        var synonyms = r.synonyms() == null ? List.<String>of() : r.synonyms().stream().map(String::trim).filter(s -> !s.isBlank()).distinct().toList();
        var related = r.relatedTermIds() == null ? List.<Long>of() : r.relatedTermIds().stream().distinct().toList();
        for (Long relatedId : related) { valid(!Objects.equals(termId, relatedId), "A term cannot be related to itself"); valid(count("SELECT count(*) FROM terminology_entries WHERE id=?", relatedId) > 0, "The related term does not exist"); }
        Map<String,Object> old = termId == null ? null : normalizeTerm(one("SELECT id,term,definition,category,status,abbreviation,synonyms::text AS synonyms,related_term_ids::text AS related_term_ids,example_usage,created_by,created_at,updated_at FROM terminology_entries WHERE id=? FOR UPDATE", termId));
        Map<String,Object> row;
        if(termId==null) row=one("INSERT INTO terminology_entries(term,definition,category,status,abbreviation,synonyms,related_term_ids,example_usage,created_by) VALUES (?,?,?,?,?,CAST(? AS jsonb),CAST(? AS jsonb),?,?) RETURNING *",r.term().trim(),r.definition(),r.category(),r.status(),r.abbreviation(),jsonValue(synonyms),jsonValue(related),r.exampleUsage(),a.id());
        else row=one("UPDATE terminology_entries SET term=?,definition=?,category=?,status=?,abbreviation=?,synonyms=CAST(? AS jsonb),related_term_ids=CAST(? AS jsonb),example_usage=?,updated_at=CURRENT_TIMESTAMP WHERE id=? RETURNING *",r.term().trim(),r.definition(),r.category(),r.status(),r.abbreviation(),jsonValue(synonyms),jsonValue(related),r.exampleUsage(),termId);
        row=normalizeTerm(row);
        db.update("INSERT INTO term_audit_logs(term_id,term_name,actor_id,action,old_values,new_values) VALUES (?,?,?,?,CAST(? AS jsonb),CAST(? AS jsonb))",id(row,"id"),row.get("term"),a.id(),termId==null?"CREATED":"UPDATED",old==null?null:jsonValue(old),jsonValue(row));
        audit(a,termId==null?"CREATE":"UPDATE","TERM",id(row,"id"));return row;
    }
    public void deleteTerm(long termId) {
        var a=actor();require(a,"TERMINOLOGY");var old=normalizeTerm(one("SELECT id,term,definition,category,status,abbreviation,synonyms::text AS synonyms,related_term_ids::text AS related_term_ids,example_usage,created_by,created_at,updated_at FROM terminology_entries WHERE id=? FOR UPDATE",termId));
        db.update("INSERT INTO term_audit_logs(term_id,term_name,actor_id,action,old_values,new_values) VALUES (?,?,?,?,CAST(? AS jsonb),CAST(? AS jsonb))",termId,old.get("term"),a.id(),"DELETED",jsonValue(old),null);
        one("DELETE FROM terminology_entries WHERE id=? RETURNING id",termId);audit(a,"DELETE","TERM",termId);
    }
    public List<Map<String,Object>> termAuditLogs(Long userId,Long termId) {
        var a=actor();require(a,"TERMINOLOGY","ADMIN");var sql=new StringBuilder("SELECT l.id,l.term_id,l.term_name,l.action,l.old_values::text AS old_values,l.new_values::text AS new_values,l.created_at,u.id AS actor_id,u.username FROM term_audit_logs l LEFT JOIN users u ON u.id=l.actor_id WHERE 1=1");var args=new ArrayList<Object>();
        if(userId!=null){sql.append(" AND l.actor_id=?");args.add(userId);}if(termId!=null){sql.append(" AND l.term_id=?");args.add(termId);}sql.append(" ORDER BY l.created_at DESC,l.id DESC LIMIT 500");
        return db.queryForList(sql.toString(),args.toArray()).stream().map(source->{var row=new LinkedHashMap<String,Object>(source);row.put("old_values",readJson(source.get("old_values"),Map.class,Map.of()));row.put("new_values",readJson(source.get("new_values"),Map.class,Map.of()));return (Map<String,Object>)row;}).toList();
    }
    public List<Map<String,Object>> prompts() {
        var a=actor();require(a,"AI_LABELER");return db.queryForList("SELECT * FROM prompt_templates WHERE created_by=? ORDER BY id DESC",a.id());
    }
    public List<Map<String,Object>> promptOptions() {
        var a=actor();require(a,"AI_LABELER","MANUAL_LABELER");
        return db.queryForList("SELECT id,name,description,content,model,is_active,created_by,created_at,updated_at FROM prompt_templates WHERE is_active=true ORDER BY model NULLS LAST, id DESC");
    }
    public Map<String,Object> savePrompt(Long promptId,Prompt r) {
        var a=actor();require(a,"AI_LABELER");Map<String,Object> row;
        if(promptId==null) row=one("INSERT INTO prompt_templates(name,description,content,model,is_active,created_by) VALUES (?,?,?,?,?,?) RETURNING *",r.name(),r.description(),r.content(),r.model(),r.active(),a.id());
        else {
            owns(a,one("SELECT * FROM prompt_templates WHERE id=? FOR UPDATE",promptId),"created_by");
            row=one("UPDATE prompt_templates SET name=?,description=?,content=?,model=?,is_active=?,updated_at=CURRENT_TIMESTAMP WHERE id=? RETURNING *",r.name(),r.description(),r.content(),r.model(),r.active(),promptId);
        }
        audit(a,promptId==null?"CREATE":"UPDATE","PROMPT",id(row,"id"));return row;
    }
    public void deletePrompt(long promptId) {
        var a=actor();require(a,"AI_LABELER");owns(a,one("SELECT * FROM prompt_templates WHERE id=? FOR UPDATE",promptId),"created_by");
        db.update("DELETE FROM prompt_templates WHERE id=?",promptId);audit(a,"DELETE","PROMPT",promptId);
    }
    public Map<String,Object> dashboard() {
        var a=actor(); if (a.role().equals("ADMIN") || a.role().equals("MANAGER")) requirePermission(a, "DASHBOARD", "READ");
        var data=new LinkedHashMap<String,Object>();
        if(a.role().equals("ADMIN")) {
            data.put("Total Accounts",count("SELECT count(*) FROM users"));data.put("Active Accounts",count("SELECT count(*) FROM users WHERE is_active=true"));
            data.put("Audit Events",count("SELECT count(*) FROM audit_logs"));
        } else if(a.role().equals("TERMINOLOGY")) {
            data.put("Terms",count("SELECT count(*) FROM terminology_entries"));data.put("In Use",count("SELECT count(*) FROM terminology_entries WHERE status='ACTIVE'"));
            data.put("Categories",count("SELECT count(DISTINCT category) FROM terminology_entries WHERE category<>''"));
        } else {
            String scope = taskScope(a);
            if (a.role().equals("AI_LABELER")) scope = "("+scope+") AND t.task_type='AI'";
            if (a.role().equals("MANUAL_LABELER")) scope = "("+scope+") AND t.task_type='MANUAL'";
            data.put("Total Tasks",count("SELECT count(*) FROM annotation_tasks t WHERE "+scope));
            data.put("Pending Review",count("SELECT count(*) FROM annotation_tasks t WHERE ("+scope+") AND status='SUBMITTED'"));
            data.put("Approved",count("SELECT count(*) FROM annotation_tasks t WHERE ("+scope+") AND status='APPROVED'"));
        }
        return data;
    }
    public Map<String,Object> statistics() { return statistics(null,null,null); }
    public Map<String,Object> statistics(Long sessionId,LocalDateTime from,LocalDateTime to) {
        return statistics(sessionId,from,to,null);
    }

    public Map<String,Object> statistics(Long sessionId,LocalDateTime from,LocalDateTime to,String assistanceMode) {
        var a=actor();require(a,"MANAGER","RESULT_ANALYST");
        if (a.role().equals("MANAGER")) requirePermission(a, "STATISTICS", "READ");
        if(from!=null&&to!=null) valid(!from.isAfter(to),"Invalid statistics date range");
        StringBuilder where=new StringBuilder(taskScope(a));var args=new ArrayList<Object>();
        if(sessionId!=null){where.append(" AND t.session_id=?");args.add(sessionId);}
        if(assistanceMode!=null){where.append(" AND t.assistance_mode=?");args.add(normalizeAssistanceMode(assistanceMode));}
        if(from!=null){where.append(" AND t.created_at>=?");args.add(from);}
        if(to!=null){where.append(" AND t.created_at<=?");args.add(to);}
        String scope=where.toString();Object[] values=args.toArray();
        var data=new LinkedHashMap<String,Object>();
        data.put("statuses",db.queryForList("SELECT t.status,count(*) AS total FROM annotation_tasks t WHERE "+scope+" GROUP BY t.status ORDER BY t.status",values));
        data.put("labels",db.queryForList("SELECT n.label_name,count(*) AS total,avg(n.confidence) AS average_confidence FROM annotations n JOIN annotation_tasks t ON t.id=n.task_id WHERE "+scope+" GROUP BY n.label_name ORDER BY total DESC",values));
        data.put("assignees",db.queryForList("SELECT u.username,count(*) AS total,count(*) FILTER (WHERE t.status='APPROVED') AS approved,count(*) FILTER (WHERE t.due_at<CURRENT_TIMESTAMP AND t.status NOT IN ('APPROVED','REJECTED')) AS overdue FROM annotation_tasks t LEFT JOIN users u ON u.id=t.assigned_to WHERE "+scope+" GROUP BY u.username ORDER BY total DESC",values));
        data.put("sectionProgress",db.queryForList("""
                SELECT t.id AS task_id,t.session_id,d.title AS document_title,u.username,t.assistance_mode,
                       sp.field_key,sp.field_name,sp.status AS section_status,t.status AS task_status,t.due_at,
                       CASE WHEN t.status='APPROVED' THEN 'COMPLETED'
                            WHEN t.due_at<CURRENT_TIMESTAMP AND t.status NOT IN ('APPROVED','REJECTED') THEN 'OVERDUE'
                            WHEN t.status='PENDING' THEN 'PENDING' ELSE 'IN_PROGRESS' END AS deadline_status
                FROM annotation_tasks t JOIN documents d ON d.id=t.document_id
                LEFT JOIN users u ON u.id=t.assigned_to
                LEFT JOIN task_section_progress sp ON sp.task_id=t.id
                WHERE (1=1)""" + " AND (" + scope + ") ORDER BY t.due_at NULLS LAST,t.id,sp.field_name",values));
        data.put("userProductivity",db.queryForList("""
                SELECT u.id AS user_id,u.username,count(DISTINCT t.id) AS assigned_tasks,
                       count(DISTINCT t.id) FILTER (WHERE t.status IN ('SUBMITTED','APPROVED')) AS submitted_tasks,
                       count(DISTINCT t.id) FILTER (WHERE t.status='APPROVED') AS completed_tasks,
                       count(sp.id) FILTER (WHERE sp.status='SAVED') AS saved_sections,
                       count(sp.id) FILTER (WHERE sp.status='SUBMITTED') AS submitted_sections,
                       count(sp.id) FILTER (WHERE sp.status='REVIEWED') AS reviewed_sections,
                       count(DISTINCT t.id) FILTER (WHERE t.due_at<CURRENT_TIMESTAMP AND t.status NOT IN ('APPROVED','REJECTED')) AS overdue_tasks
                FROM annotation_tasks t LEFT JOIN users u ON u.id=t.assigned_to
                LEFT JOIN task_section_progress sp ON sp.task_id=t.id
                WHERE (1=1)""" + " AND (" + scope + ") GROUP BY u.id,u.username ORDER BY completed_tasks DESC,u.username",values));
        data.put("timeComparison",db.queryForList("""
                SELECT t.assistance_mode,count(DISTINCT t.id) AS sample_size,
                       round(avg(w.total_seconds)::numeric,2) AS average_seconds,
                       round(percentile_cont(0.5) WITHIN GROUP (ORDER BY w.total_seconds)::numeric,2) AS median_seconds
                FROM annotation_tasks t
                JOIN (SELECT task_id,sum(active_seconds) AS total_seconds FROM work_time_entries WHERE task_id IS NOT NULL GROUP BY task_id) w ON w.task_id=t.id
                WHERE (1=1)""" + " AND (" + scope + ") AND t.task_type='MANUAL' AND t.status IN ('SUBMITTED','APPROVED') GROUP BY t.assistance_mode ORDER BY t.assistance_mode",values));
        data.put("overdueTasks",db.queryForList("SELECT t.id,d.title AS document_title,u.username,t.status,t.due_at,t.assistance_mode FROM annotation_tasks t JOIN documents d ON d.id=t.document_id LEFT JOIN users u ON u.id=t.assigned_to WHERE ("+scope+") AND t.due_at<CURRENT_TIMESTAMP AND t.status NOT IN ('APPROVED','REJECTED') ORDER BY t.due_at",values));
        if(a.role().equals("MANAGER")) data.put("reviewCases",reviewCases(null));
        return data;
    }
}
