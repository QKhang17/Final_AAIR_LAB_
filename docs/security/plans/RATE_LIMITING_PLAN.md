# Rate Limiting Fix Plan

## Changes

- Auth layer — thêm distributed login limiter theo IP + account, trả 429.
- Sensitive operations — giới hạn upload và AI execution theo user/tenant.

## New files

- Rate-limit integration tests and trusted-proxy config.

## Verification goals

- [ ] Login brute force bị 429 sau ngưỡng.
- [ ] Không thể bypass bằng spoofed `X-Forwarded-For`.

## Manual verification (for the human)

- Replay 50 login requests trên staging và kiểm tra audit/lockout behavior.
