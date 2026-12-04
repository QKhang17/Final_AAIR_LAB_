# SSRF Fix Plan

## Changes

- Không cần thay đổi hiện tại.
- Nếu thêm user-supplied URL, tạo validator server-side trước HTTP client.

## New files

- SSRF regression tests nếu có URL import/proxy.

## Verification goals

- [ ] Chỉ http/https.
- [ ] Block localhost, private/link-local IPv4/IPv6 sau DNS resolution.

## Manual verification (for the human)

- Test 127.0.0.1, localhost, 169.254.169.254, RFC1918 và IPv6 loopback.
