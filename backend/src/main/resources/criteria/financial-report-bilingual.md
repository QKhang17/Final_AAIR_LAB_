# Tiêu chí trích xuất báo cáo tài chính / Financial report extraction criteria

Tệp này là nguồn chuẩn cho mọi quy tắc và định nghĩa chỉ tiêu. / This file is the authoritative source for all extraction rules and indicator definitions.

## Quy tắc / Rules

1. Chỉ dùng thông tin có trong văn bản hoặc bảng của báo cáo. / Use only information present in the report text or tables.
2. Không suy đoán hoặc tự tính giá trị không được báo cáo ghi rõ. / Do not infer or calculate values that the report does not state explicitly.
3. Nếu không tìm thấy chỉ tiêu, trả về `null`. / Return `null` when an indicator is not found.
4. Chuẩn hóa mọi số tiền về VND. / Normalize all monetary values to VND.
5. Nhân giá trị ghi bằng triệu đồng với 1.000.000. / Multiply values stated in million VND by 1,000,000.
6. Nhân giá trị ghi bằng nghìn đồng với 1.000. / Multiply values stated in thousand VND by 1,000.
7. Nhân giá trị ghi bằng tỷ đồng với 1.000.000.000. / Multiply values stated in billion VND by 1,000,000,000.
8. Dấu trừ hoặc ngoặc đơn đều biểu thị số âm, ví dụ `(123)` là `-123`. / A minus sign or parentheses indicates a negative number; `(123)` means `-123`.
9. Ưu tiên kỳ hiện tại, không lấy cột kỳ trước. / Prefer the current reporting period over prior-period columns.
10. Với báo cáo quý, ưu tiên số lũy kế từ đầu năm nếu có cả số quý và số lũy kế. / For quarterly reports, prefer year-to-date figures when both quarter and cumulative figures are shown.
11. Ưu tiên báo cáo hợp nhất so với báo cáo riêng. / Prefer consolidated over standalone statements.
12. Trả về JSON hợp lệ, không thêm lời giải thích. / Return valid JSON without explanatory prose.

## Chỉ tiêu / Indicators

| Key | Tên tiếng Việt | English term | Định nghĩa tiếng Việt | English definition |
| --- | --- | --- | --- | --- |
| `company_name` | Tên công ty | Company name | Tên đầy đủ của doanh nghiệp | Full legal name of the company |
| `ticker` | Mã chứng khoán | Stock ticker | Mã chứng khoán, nếu có | Stock ticker, if available |
| `industry` | Ngành nghề | Industry | Ngành nghề, nếu có | Industry, if available |
| `report_period` | Kỳ báo cáo | Reporting period | Kỳ báo cáo: Q1, Q2, Q3, Q4 hoặc FY | Reporting period: Q1, Q2, Q3, Q4, or FY |
| `report_year` | Năm báo cáo | Reporting year | Năm báo cáo | Reporting year |
| `revenue` | Doanh thu thuần | Net revenue | Doanh thu thuần về bán hàng và cung cấp dịch vụ | Net revenue from sales and services |
| `cost_of_goods_sold` | Giá vốn hàng bán | Cost of goods sold | Giá vốn hàng bán | Cost of goods sold |
| `gross_profit` | Lợi nhuận gộp | Gross profit | Lợi nhuận gộp | Gross profit |
| `selling_expense` | Chi phí bán hàng | Selling expenses | Chi phí bán hàng | Selling expenses |
| `admin_expense` | Chi phí quản lý doanh nghiệp | Administrative expenses | Chi phí quản lý doanh nghiệp | General and administrative expenses |
| `operating_profit` | Lợi nhuận thuần từ hoạt động kinh doanh | Operating profit | Lợi nhuận thuần từ hoạt động kinh doanh | Net operating profit |
| `profit_before_tax` | Lợi nhuận trước thuế | Profit before tax | Tổng lợi nhuận kế toán trước thuế | Profit before tax |
| `net_profit` | Lợi nhuận sau thuế | Net profit | Lợi nhuận sau thuế thu nhập doanh nghiệp | Profit after corporate income tax |
| `total_assets` | Tổng tài sản | Total assets | Tổng cộng tài sản | Total assets |
| `current_assets` | Tài sản ngắn hạn | Current assets | Tài sản ngắn hạn | Current assets |
| `non_current_assets` | Tài sản dài hạn | Non-current assets | Tài sản dài hạn | Non-current assets |
| `cash` | Tiền và tương đương tiền | Cash and cash equivalents | Tiền và các khoản tương đương tiền | Cash and cash equivalents |
| `total_liabilities` | Tổng nợ phải trả | Total liabilities | Tổng nợ phải trả | Total liabilities |
| `current_liabilities` | Nợ ngắn hạn | Current liabilities | Nợ ngắn hạn | Current liabilities |
| `long_term_liabilities` | Nợ dài hạn | Long-term liabilities | Nợ dài hạn | Long-term liabilities |
| `equity` | Vốn chủ sở hữu | Equity | Vốn chủ sở hữu | Equity |
| `cfo` | Lưu chuyển tiền thuần từ hoạt động kinh doanh | Operating cash flow | Lưu chuyển tiền thuần từ hoạt động kinh doanh | Net cash flow from operating activities |
| `cfi` | Lưu chuyển tiền thuần từ hoạt động đầu tư | Investing cash flow | Lưu chuyển tiền thuần từ hoạt động đầu tư | Net cash flow from investing activities |
| `cff` | Lưu chuyển tiền thuần từ hoạt động tài chính | Financing cash flow | Lưu chuyển tiền thuần từ hoạt động tài chính | Net cash flow from financing activities |
| `net_cash_flow` | Lưu chuyển tiền thuần trong kỳ | Net cash flow | Lưu chuyển tiền thuần trong kỳ | Net cash flow for the period |
