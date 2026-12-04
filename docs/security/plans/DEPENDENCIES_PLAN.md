# Dependencies Fix Plan

## Changes

- `frontend/package.json` — pin exact production versions hoặc enforce lockfile-only CI.
- Backend build — thêm OWASP Dependency-Check/OSV scan trong CI.

## New files

- Dependency audit CI workflow.

## Verification goals

- [ ] `npm audit` và Maven dependency scan không có high/critical.
- [ ] Lockfile và manifest không drift ngoài review.
- [ ] Package update có registry/provenance check.

## Manual verification (for the human)

- Review report trước mỗi release và cập nhật Spring/PDFBox/JJWT theo security advisory.
