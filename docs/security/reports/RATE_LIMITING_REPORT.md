# Rate Limiting Security Report

## Status: MITIGATED (single-instance; shared-store pending for multi-instance)

## Findings

- `LoginRateLimiter` giới hạn 10 lần thất bại trong 15 phút theo IP + username, có giới hạn bộ nhớ 10.000 key.
- `AiRateLimiter` giới hạn 5 lần chạy AI/user trong 15 phút trước khi gọi provider.
- Không thấy password reset/registration endpoint, nhưng login là endpoint public.

## What's at risk

Các limiter hiện là in-memory; khi chạy nhiều instance, attacker có thể phân tán request qua node khác nếu chưa dùng shared store.

## What's already secure

- Password verification dùng BCrypt.
- Lỗi login không tiết lộ username có tồn tại hay không.

## Recommendations

Đưa login/AI quota vào Redis hoặc shared store khi scale nhiều instance; giữ giới hạn hiện tại và không tin `X-Forwarded-For` nếu proxy chưa được trust-configured.
