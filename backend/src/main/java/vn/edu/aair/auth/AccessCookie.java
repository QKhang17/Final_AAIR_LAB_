package vn.edu.aair.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/** Builds the HttpOnly cookie that carries the access token. */
@Component
public class AccessCookie {
    public static final String NAME = "AAIR_ACCESS";

    private final boolean secure;
    private final String sameSite;

    public AccessCookie(
            @Value("${app.auth.cookie-secure:false}") boolean secure,
            @Value("${app.auth.cookie-same-site:Lax}") String sameSite
    ) {
        this.secure = secure;
        this.sameSite = sameSite;
    }

    public String issue(String token, long maxAgeSeconds) {
        return build(token, maxAgeSeconds);
    }

    public String clear() {
        return build("", 0);
    }

    private String build(String value, long maxAgeSeconds) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path("/")
                .maxAge(maxAgeSeconds)
                .build()
                .toString();
    }
}
