# Payment Webhooks Security Report

## Status: N/A

## Findings

Không thấy Stripe SDK, payment controller hoặc webhook endpoint trong backend/frontend/dependency manifests.

## What's at risk

Không có payment flow hiện tại để đánh giá chữ ký/idempotency.

## What's already secure

Không có endpoint thanh toán public trong scope hiện tại.

## Recommendations

Nếu thêm Stripe/payment, verify signature trên raw body, reject missing/invalid signature, lưu event ID để chống replay và xử lý failure lifecycle.
