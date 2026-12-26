package vn.edu.aair.workflow;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class WorkspaceRequests {
    private WorkspaceRequests() {}
    public record CreateUser(@NotBlank @Pattern(regexp="[A-Za-z0-9_.-]{3,50}") String username,
                             @NotBlank @Email @Size(max=254) String email,
                             String role) {}
    public record UpdateUser(@NotBlank String role, @NotNull Boolean active) {}
    public record Password(@NotBlank String currentPassword, @NotBlank @Size(min=8,max=72) String newPassword) {}
    public record Document(@NotBlank @Size(max=200) String title, @Size(max=30) String documentType) {}
    public record Session(
            @NotBlank(message="Session name is required")
            @Size(max=150, message="Session name must be at most 150 characters")
            String name,

            @Size(max=10000, message="Description must be at most 10,000 characters")
            String description,

            @NotBlank(message="Session type is required")
            @Pattern(regexp="^(AI|MANUAL)$", message="Session type must be AI or MANUAL")
            String sessionType,

            @NotNull(message="Due date is required")
            @Future(message="Due date must be in the future")
            LocalDateTime dueAt,

            @JsonAlias("documentIds")
            List<@NotNull @Positive Long> documents,

            // MANUAL sessions require exactly two labelers; AI sessions legitimately send [].
            // The conditional rule (including the required Reviewer or Result Analyst) is
            // enforced by WorkspaceService.validateSessionAssignment.
            @Size(max=2, message="Manual sessions can have at most two Manual Labelers")
            List<@NotNull @Positive Long> manualLabelerIds,

            @Positive(message="aiLabelerId must be positive")
            Long aiLabelerId,

            @Positive(message="reviewerId must be positive")
            Long reviewerId,

            @Positive(message="analystId must be positive")
            Long analystId,

            @Pattern(regexp="^(NONE|AI_ASSISTED)$", message="Assistance mode must be NONE or AI_ASSISTED")
            String assistanceMode
    ) {
        public Session(String name, String description, String sessionType, LocalDateTime dueAt) {
            this(name, description, sessionType, dueAt, null, null, null, null, null, null);
        }

        /** Backwards-compatible constructor for callers that predate analyst assignment. */
        public Session(String name, String description, String sessionType, LocalDateTime dueAt,
                       List<Long> documents, List<Long> manualLabelerIds, Long aiLabelerId,
                       Long reviewerId, String assistanceMode) {
            this(name, description, sessionType, dueAt, documents, manualLabelerIds,
                    aiLabelerId, reviewerId, null, assistanceMode);
        }
    }
    public record Members(@NotNull @Size(max=200) List<@NotNull @Positive Long> userIds) {}
    /** @param dueAt the new due date, or null to keep the current one */
    public record SessionEdit(@NotBlank(message="Session name is required")
                              @Size(max=150, message="Session name must be at most 150 characters") String name,
                              @Size(max=10000, message="Description must be at most 10,000 characters") String description,
                              @Future(message="Due date must be in the future") LocalDateTime dueAt,
                              @Size(max=3) List<@NotNull @Valid Replacement> replacements) {}
    public record Replacement(@NotNull @Positive Long fromUserId, @NotNull @Positive Long toUserId) {}
    public record State(@NotBlank String status) {}
    public record ManualSwitch(@NotBlank @Size(max=500) String reason) {}
    public record Task(@NotNull @Positive Long documentId, @NotNull @Positive Long sessionId,
                       @NotBlank String taskType, @Positive Long assignedTo, LocalDateTime dueAt,
                       @Pattern(regexp="^(NONE|AI_ASSISTED)$") String assistanceMode) {
        public Task(Long documentId, Long sessionId, String taskType, Long assignedTo, LocalDateTime dueAt) {
            this(documentId, sessionId, taskType, assignedTo, dueAt, null);
        }
    }
    public record Assignment(@NotNull @Positive Long userId) {}
    public record Label(@NotBlank @Size(max=150) String labelName, @Size(max=20000) String labelValue,
                        @NotNull @Positive Integer sourcePage,
                        @DecimalMin("0") @DecimalMax("1") BigDecimal confidence,
                        Map<String,Object> sourceBbox, @Size(max=20000) String sourceLabel, Boolean reviewed) {
        public Label(String labelName,String labelValue,Integer sourcePage,BigDecimal confidence,Map<String,Object> sourceBbox) {
            this(labelName,labelValue,sourcePage,confidence,sourceBbox,null,false);
        }
        public Label(String labelName, String labelValue, Integer sourcePage, BigDecimal confidence) {
            this(labelName, labelValue, sourcePage, confidence, null,null,false);
        }
    }
    public record Labels(@NotNull @Size(max=500) List<@NotNull @Valid Label> labels) {}
    public record DraftLabel(@Size(max=150) String labelName, @Size(max=20000) String labelValue,
                             @Positive Integer sourcePage, @DecimalMin("0") @DecimalMax("1") BigDecimal confidence,
                             @Size(max=20000) String sourceLabel, Map<String,Object> sourceBbox, Boolean reviewed) {
        public DraftLabel(String labelName,String labelValue,Integer sourcePage,BigDecimal confidence,String sourceLabel,Map<String,Object> sourceBbox) {
            this(labelName,labelValue,sourcePage,confidence,sourceLabel,sourceBbox,false);
        }
    }
    public record ManualDraft(@NotNull @PositiveOrZero Long revision,
                              @NotNull @Size(max=500) List<@NotNull @Valid DraftLabel> labels) {}
    public record Review(@NotBlank String decision, @Size(max=10000) String feedback) {}
    public record SectionState(@NotBlank @Pattern(regexp="^IN_PROGRESS$") String status) {}
    public record WorkTimeStart(@Positive Long taskId, @Positive Long reviewCaseId) {}
    public record WorkTimeStop(@NotBlank @Pattern(regexp="^(SAVE|SUBMIT|COMPLETE|PAGE_HIDDEN|IDLE|MANUAL|STALE)$") String reason) {}
    public record ReviewCaseCreate(@NotNull @Positive Long leftTaskId, @NotNull @Positive Long rightTaskId,
                                   @NotNull @Positive Long assignedTo, @NotNull @Future LocalDateTime dueAt) {}
    public record ReviewFieldDecision(@NotBlank @Pattern(regexp="^(LEFT|RIGHT|CUSTOM)$") String selectedSource,
                                      @NotBlank @Size(max=20000) String finalValue,
                                      @Positive @Max(10000) Integer finalSourcePage,
                                      @Size(max=10000) String feedback) {}
    public record Term(@NotBlank @Size(max=200) String term, @NotBlank @Size(max=20000) String definition,
                       @Size(max=100) String category, @NotBlank String status,
                       @Size(max=100) String abbreviation,
                       @Size(max=50) List<@NotBlank @Size(max=200) String> synonyms,
                       @Size(max=50) List<@Positive Long> relatedTermIds,
                       @Size(max=5000) String exampleUsage) {
        public Term(String term, String definition, String category, String status) {
            this(term, definition, category, status, null, List.of(), List.of(), null);
        }
    }
    public record Prompt(@NotBlank @Size(max=150) String name, @Size(max=10000) String description,
                         @NotBlank @Size(max=30000) String content, @Size(max=100) String model,
                         @NotNull Boolean active) {}
    public record AiRun(@NotBlank @Pattern(regexp="Gemini|Groq|ChatGPT|Claude") String provider,
                        @Size(max=30000) String prompt) {}
    public record AnalysisFieldAction(@Size(max=10000) String note, UUID redoRunId,
                                      @NotNull Boolean redoConfirmed) {}
    public record AnalysisComplete(@Positive Long sessionId) {}
    public record PermissionChange(@NotBlank String feature, @NotBlank String action, @NotNull Boolean enabled) {}
    public record UpdatePermissions(@NotNull @Size(max=64) List<@NotNull @Valid PermissionChange> permissions) {}
    public record UserPermissionChange(@NotBlank String feature, @NotBlank String action, Boolean enabled) {}
    public record UpdateUserPermissions(@NotNull @Size(max=64) List<@NotNull @Valid UserPermissionChange> permissions) {}
}
