package vn.edu.aair.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.aair.dto.ApiResponse;
import vn.edu.aair.workflow.WorkspaceRequests.Password;
import vn.edu.aair.workflow.WorkspaceService;

@RestController
public class PasswordController {
    private final WorkspaceService workspace;
    private final AuthService authService;
    private final AccessCookie accessCookie;

    public PasswordController(WorkspaceService workspace, AuthService authService, AccessCookie accessCookie) {
        this.workspace = workspace;
        this.authService = authService;
        this.accessCookie = accessCookie;
    }

    /** Ends every other session of the account and keeps this one signed in with a new token. */
    @PutMapping("/api/profile/password")
    public ResponseEntity<ApiResponse<LoginResponse>> change(@Valid @RequestBody Password request, Authentication authentication) {
        workspace.password(request);
        LoginResponse session = authService.renewSession(authentication.getName());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, accessCookie.issue(session.accessToken(), session.expiresIn()))
                .body(ApiResponse.success("Password changed successfully", session));
    }
}
