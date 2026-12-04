# XSS Security Report

## Status: MITIGATED (legacy inline code still requires regression testing)

## Findings

- Most API-backed HTML rendering in `main/JavaScript/workspace.js` and `main/JavaScript/manualReview.js` now escapes dynamic values.
- `main/JavaScript/resultAnalysisViewAll.js` now renders API errors with a text node and attaches Retry with `addEventListener`; it no longer interpolates `error.message` into `innerHTML`.
- The static application still contains legacy inline handlers/scripts, but Vite now hashes those exact sources and uses CSP `unsafe-hashes`; `unsafe-inline` is not present.

- `main/JavaScript/workspace.js` đã có helper escape cho các template HTML còn lại; các field từ API được escape hoặc đưa qua DOM text APIs.
- React pages an toàn hơn ở các vị trí render text mặc định vì React escape text, nhưng legacy `main/` là luồng chạy chính.

## What's at risk

Stored XSS vẫn cần regression test trên mọi field nhập liệu; JWT không còn nằm trong localStorage/sessionStorage nên impact của XSS giảm, nhưng cookie HttpOnly vẫn có thể bị lạm dụng qua request trong phiên.

## What's already secure

- Một số vị trí dùng `textContent`, `Option`, DOM nodes và `encodeURIComponent`.
- Backend giới hạn độ dài nhiều input, nhưng length validation không ngăn HTML/JS.

## Recommendations

1. Thay template `innerHTML` bằng DOM API/textContent hoặc framework rendering.
2. Nếu bắt buộc rich text, sanitize bằng DOMPurify với allowlist tối thiểu.
3. Giữ CSP hash/allowlist và chuyển dần inline handlers sang listeners để giảm số hash.
4. Viết test với payload `<img src=x onerror=alert(1)>` ở title, session, term, label, prompt và audit detail.
