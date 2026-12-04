# Secrets Exposure Security Report

## Status: HIGH (provider rotation pending)

## Findings

- The previously present `backend/src/main/resources/application-ai-keys.yml` and its stale build copy have been removed from the workspace.
- `backend/src/main/resources/application.yml` now imports only an optional external mounted file and environment-backed values, so provider credentials are not packaged by the source resource tree.
- `git ls-files` and the current `git log --all --full-history` check did not find this file tracked in the current repository history. `gitleaks` is not installed, so full history/CI/artifact verification remains incomplete.
- The frontend live scan checked 20 sensitive paths and found no exposed `.env`, `.git`, key or dump file on `http://127.0.0.1:5173`.

- `backend/src/main/resources/application.yml` không còn fallback JWT signing key; thiếu key hoặc key dưới 32 bytes làm ứng dụng fail-fast.
- Provider key cũ từng tồn tại local và không bị `git ls-files` theo kết quả kiểm tra; không in giá trị key.
- `.env` và `application-ai-keys.yml` được ignore; `.env.example`/`application-ai-keys.example.yml` dùng placeholder.
- Live scan frontend local kiểm tra 20 đường dẫn nhạy cảm và không serve `.env`, `.git`, dump, key hoặc log.

## What's at risk

Anyone who obtains the local file, build directory, packaged JAR, CI artifact or logs containing these values can make billable AI requests or access provider resources. If either key has ever been used outside a strictly private machine, treat it as compromised.

Ai biết source có thể ký JWT giả nếu deployment dùng fallback. Nếu file key local từng bị chia sẻ, commit, backup hoặc log, API provider có thể bị lạm dụng và phát sinh chi phí.

## What's already secure

- Secret files đang bị ignore và không có bằng chứng bị Vite serve.
- API keys chỉ được inject vào backend `AiExtractionService`, không nằm trong frontend bundle.
- `.env.example` không chứa credential thực.

## Recommendations

1. Revoke/rotate the Gemini and Groq keys immediately; do not paste the values into tickets, commits or chat.
2. The real-key file has been removed from `src/main/resources`; credentials now load only from deployment secrets or an external file outside the classpath.
3. Clean any remote CI caches/artifacts that may have been built before this change.
4. Run `gitleaks detect --source . --verbose` and scan released JAR/container layers before public deployment.

1. Bỏ fallback JWT; thiếu key hoặc key dưới 32 bytes phải làm ứng dụng không khởi động.
2. Dùng secret manager/CI secret cho JWT, DB, SMTP và AI keys.
3. Kiểm tra toàn bộ Git history bằng gitleaks trước khi public/deploy; nếu key từng bị lộ thì rotate.
4. Không package `application-ai-keys.yml` vào artifact chia sẻ; giữ file local ngoài source tree nếu có thể.
