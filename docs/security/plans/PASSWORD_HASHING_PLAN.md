# Password Hashing Fix Plan

## Changes

- Không có fix bắt buộc từ audit.
- Benchmark BCrypt cost và thêm first-login password change nếu policy cần.

## New files

- Password policy tests.

## Verification goals

- [ ] Password mới luôn dùng BCrypt/Argon2/scrypt.
- [ ] Không có weak hash legacy.

## Manual verification (for the human)

- Kiểm tra database chỉ chứa hash, không chứa plaintext/password email logs.
