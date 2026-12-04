# Error Handling Fix Plan

## Changes

- Actuator config — expose tối thiểu và yêu cầu auth/network restriction.
- Production profile — disable debug/error detail và docs exposure.

## New files

- Error/actuator endpoint integration tests.

## Verification goals

- [ ] 500 response không có stack trace/path/SQL.
- [ ] `/actuator/*`, docs và debug endpoints không public ngoài health policy.

## Manual verification (for the human)

- Gọi các endpoint framework phổ biến trên staging.
