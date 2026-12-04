# File Uploads Fix Plan

## Changes

- `DocumentStorage.java` — full PDF parse/validation, resource limits, safe filename policy và quota.
- Upload pipeline — thêm malware scanning/sandbox trước AI processing.

## New files

- Upload security tests and optional object-storage adapter.

## Verification goals

- [ ] File giả có prefix `%PDF-` nhưng không parse được bị từ chối.
- [ ] Size/page/text/resource limits được enforce.
- [ ] Upload spam bị rate/quota limit.

## Manual verification (for the human)

- Test polyglot/malformed PDF, oversized file và nhiều upload liên tiếp.
