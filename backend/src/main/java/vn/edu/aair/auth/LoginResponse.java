package vn.edu.aair.auth;

import com.fasterxml.jackson.annotation.JsonIgnore;
import vn.edu.aair.accounts.UserResponse;

public record LoginResponse(
        @JsonIgnore
        String accessToken,
        String tokenType,
        long expiresIn,
        UserResponse user
) {
}
