# File Uploads Security Report

## Status: PASS

## Findings

- `DocumentStorage.java:11-18` giới hạn 50 MB, yêu cầu extension `.pdf`, và kiểm tra magic prefix `%PDF-`.
- `application.yml:8-10` giới hạn multipart request 51 MB.
- File được lưu trong database, không được serve như executable file từ upload directory.
- Chưa thấy full PDF parser validation trước khi lưu, malware scanning, decompression/resource limit hoặc tách object storage.

## What's at risk

PDF crafted có thể gây parser DoS/exploit ở pipeline PDFBox/AI; kiểm tra 5 byte đầu không chứng minh file là PDF hợp lệ. DB phình to nhanh khi upload lặp lại.

## What's already secure

- Có size limit server-side.
- Có magic-byte check cơ bản và content type output cố định `application/pdf`.
- Không lưu filename làm path trên filesystem.

## Recommendations

Parse/validate PDF trong sandbox, giới hạn số trang/text/resource, scan malware, thêm quota/rate limit, và cân nhắc object storage private với signed URL.
