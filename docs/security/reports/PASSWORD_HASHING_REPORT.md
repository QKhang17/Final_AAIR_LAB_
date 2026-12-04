# Password Hashing Security Report

## Status: PASS

## Findings

- `SecurityConfig.java:39-42` dùng `BCryptPasswordEncoder(10)`.
- `AuthService` chỉ dùng `PasswordEncoder.matches()` và `WorkspaceService` encode mật khẩu mới.
- Không thấy MD5, SHA-1 hoặc SHA-256 được dùng để hash password.

## What's at risk

BCrypt cost 10 có thể cần nâng theo benchmark production, nhưng không phải weak algorithm.

## What's already secure

- Entity đánh dấu password `@JsonIgnore`.
- Password generation dùng `SecureRandom` và mật khẩu ban đầu không trả trong API response.

## Recommendations

Benchmark cost factor, thêm password history/expiry nếu policy yêu cầu, và buộc đổi mật khẩu ban đầu khi user đăng nhập lần đầu.
