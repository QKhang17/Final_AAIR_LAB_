# Payment Webhooks Fix Plan

## Changes

- Không cần thay đổi khi AAIR chưa có payment.

## New files

- Nếu thêm Stripe: webhook controller, signature/idempotency tests.

## Verification goals

- [ ] Invalid/missing signature trả 400.
- [ ] Duplicate event ID không xử lý hai lần.

## Manual verification (for the human)

- Replay một webhook hợp lệ và một webhook đã xử lý.
