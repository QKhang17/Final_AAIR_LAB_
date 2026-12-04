# SSRF Security Report

## Status: PASS

## Findings

- Không thấy tính năng fetch URL do người dùng cung cấp, link preview, proxy ảnh hoặc webhook URL tester.
- AI provider URLs trong `AiExtractionService` là hằng số code; provider name chỉ chọn từ allowlist.

## What's at risk

Chưa thấy đường dẫn SSRF trực tiếp. Nếu sau này cho phép user nhập provider URL hoặc import URL, đánh giá này không còn hợp lệ.

## What's already secure

- Provider selection được giới hạn bởi DTO pattern và map provider cố định.
- Không có HTTP request tới URL từ request body ngoài các endpoint provider hard-coded.

## Recommendations

Giữ provider endpoint trong server-side allowlist; nếu bổ sung URL user-supplied, resolve DNS và block private/link-local IP trước khi request.
