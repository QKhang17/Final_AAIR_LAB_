# Kiểm tra từng điều khiển giao diện

Nguồn đầy đủ và dòng mã nằm trong [bản đồ](SYSTEM_AUDIT_INVENTORY.md). BLOCKED nghĩa là chưa thực hiện riêng thao tác này qua giao diện. Việc mở trang hoặc gọi API không xác minh nút tương ứng. Các mẫu đã thao tác được ghi riêng trong `browser-results.json`.


## `frontend/mpa/main/HTML/Admin/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 40 | a · `../../HTML/Admin/Dashboard.html` · KDAI Lab admin dashboard KDAI Lab Operations | BLOCKED · chưa kiểm tra riêng qua UI |
| 47 | a · `../../HTML/Admin/Dashboard.html` · dashboard Overview | BLOCKED · chưa kiểm tra riêng qua UI |
| 50 | a · `../../HTML/Admin/ManagerManagement.html` · group Users | BLOCKED · chưa kiểm tra riêng qua UI |
| 53 | a · `../../HTML/Admin/PermissionManagement.html` · security_update_good Permissions | BLOCKED · chưa kiểm tra riêng qua UI |
| 56 | a · `../../HTML/Admin/LogView.html` · history Audit logs | BLOCKED · chưa kiểm tra riêng qua UI |
| 59 | a · `../../HTML/Admin/SystemMonitoring.html` · monitoring System monitoring | BLOCKED · chưa kiểm tra riêng qua UI |
| 81 | select · `adminTimeFilter` · Time period | BLOCKED · chưa kiểm tra riêng qua UI |
| 82 | button · `button` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |
| 171 | input · `adminAuditSearch` · Search activities... | BLOCKED · chưa kiểm tra riêng qua UI |
| 174 | select · `adminAuditUser` · Filter by user | BLOCKED · chưa kiểm tra riêng qua UI |
| 174 | select · `adminAuditAction` · Filter by action | BLOCKED · chưa kiểm tra riêng qua UI |
| 174 | button · `button` · View Full Audit | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Admin/LogView.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 59 | input · `auditLogSearch` · Search ... | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 86 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 94 | button · `clearRelatedActivities` · Clear related activity filter | BLOCKED · chưa kiểm tra riêng qua UI |
| 95 | button · `adminRefreshLog` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |
| 170 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 186 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 197 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 208 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 219 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 230 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 241 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 252 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 287 | button · `button` · Close log details close | BLOCKED · chưa kiểm tra riêng qua UI |
| 295 | button · `viewRelatedActivities` · hub Filter by this resource | BLOCKED · chưa kiểm tra riêng qua UI |
| 300 | button · `button` · IP blocking is not available yet Block IP Temporarily | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Admin/ManagerManagement.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 56 | a · `../../HTML/Admin/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 73 | a · `../../HTML/Admin/ManagerManagement.html` · group Users | BLOCKED · chưa kiểm tra riêng qua UI |
| 89 | a · `../../HTML/Admin/PermissionManagement.html` · security_update_good Permission | BLOCKED · chưa kiểm tra riêng qua UI |
| 106 | a · `../../HTML/Admin/LogView.html` · history Audit Logs | BLOCKED · chưa kiểm tra riêng qua UI |
| 162 | input · `text` · Search users… | BLOCKED · chưa kiểm tra riêng qua UI |
| 179 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 188 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 198 | button · `button` · add New | PASS · mở biểu mẫu hoặc kích hoạt chọn tệp |
| 268 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 284 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 295 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 306 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 328 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 339 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 350 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 383 | button · `button` · Close manager dialog close | BLOCKED · chưa kiểm tra riêng qua UI |
| 397 | input · `text` · e.g. John | BLOCKED · chưa kiểm tra riêng qua UI |
| 404 | input · `text` · e.g. Doe | BLOCKED · chưa kiểm tra riêng qua UI |
| 414 | input · `email` · john.doe@aair.lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 424 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 438 | button · `button` · Cancel | BLOCKED · chưa kiểm tra riêng qua UI |
| 443 | button · `submit` · Create | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Admin/PermissionManagement.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 28 | a · `../../HTML/Admin/Dashboard.html` · Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 30 | a · `../../HTML/Admin/ManagerManagement.html` · Users | BLOCKED · chưa kiểm tra riêng qua UI |
| 32 | a · `../../HTML/Admin/PermissionManagement.html` · Permission | BLOCKED · chưa kiểm tra riêng qua UI |
| 34 | a · `../../HTML/Admin/LogView.html` · Audit Logs | BLOCKED · chưa kiểm tra riêng qua UI |
| 43 | button · `permissionToolbarSave` · save Save Changes | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Admin/SystemMonitoring.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 53 | button · `button` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Admin/Task.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 13 | a · `Dashboard.html` · Admin Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/contactus.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 31 | a · `#main-content` · Skip to content | BLOCKED · chưa kiểm tra riêng qua UI |
| 36 | a · `home.html` · KDAI Lab home | BLOCKED · chưa kiểm tra riêng qua UI |
| 41 | button · `button` · Platform | BLOCKED · chưa kiểm tra riêng qua UI |
| 45 | a · `home.html#features` · Document Intelligence Explore KDAI's evidence-first document tooling. | BLOCKED · chưa kiểm tra riêng qua UI |
| 49 | a · `signIn.html` · Annotation workspace Open the shared annotation workspace. | BLOCKED · chưa kiểm tra riêng qua UI |
| 53 | a · `home.html#workflow` · Review & consensus See how experts and models resolve differences. | BLOCKED · chưa kiểm tra riêng qua UI |
| 60 | button · `button` · Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 64 | a · `team.html` · Team Meet the people behind KDAI's applied research. | BLOCKED · chưa kiểm tra riêng qua UI |
| 68 | a · `researchpaper.html` · Publications Read papers, methods, and empirical findings. | BLOCKED · chưa kiểm tra riêng qua UI |
| 72 | a · `researchtasks.html` · Research studies View the lab's research studies. | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | a · `home.html#about` · Benchmarks VN-CorpBench, FinIE-LLM, and more. | BLOCKED · chưa kiểm tra riêng qua UI |
| 82 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 83 | a · `home.html#about` · About | BLOCKED · chưa kiểm tra riêng qua UI |
| 86 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 87 | button · `homeMenuToggle` · Open navigation | BLOCKED · chưa kiểm tra riêng qua UI |
| 114 | a · `#contactForm` · Use the inquiry form below | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `#contactForm` · Discuss Research → | BLOCKED · chưa kiểm tra riêng qua UI |
| 137 | a · `#contactForm` · FAQ & Inquiries → | BLOCKED · chưa kiểm tra riêng qua UI |
| 149 | form · `contactForm` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 153 | input · `fullName` · Enter your name | BLOCKED · chưa kiểm tra riêng qua UI |
| 157 | input · `emailAddress` · you@example.com | BLOCKED · chưa kiểm tra riêng qua UI |
| 161 | select · `inquiryType` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 170 | input · `subject` · What is your inquiry about? | BLOCKED · chưa kiểm tra riêng qua UI |
| 174 | textarea · `messageBody` · Write your message or project abstract... | BLOCKED · chưa kiểm tra riêng qua UI |
| 181 | button · `submitContactBtn` · Send message | BLOCKED · chưa kiểm tra riêng qua UI |
| 191 | button · `resetContactBtn` · Send another message | BLOCKED · chưa kiểm tra riêng qua UI |
| 203 | a · `home.html` · KDAI Lab home KDAI Lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 207 | a · `#contactForm` · Contact KDAI Lab @ | BLOCKED · chưa kiểm tra riêng qua UI |
| 208 | a · `https://github.com/QKhang17/AAIRLAB` · KDAI Lab on GitHub GH | BLOCKED · chưa kiểm tra riêng qua UI |
| 211 | a · `home.html#features` · Features | BLOCKED · chưa kiểm tra riêng qua UI |
| 211 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 211 | a · `signIn.html` · Workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 212 | a · `home.html#about` · About KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 212 | a · `team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 212 | a · `researchpaper.html` · Research papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 212 | a · `contactus.html` · Contact us | BLOCKED · chưa kiểm tra riêng qua UI |
| 215 | a · `#contactForm` · Send an inquiry | BLOCKED · chưa kiểm tra riêng qua UI |
| 219 | a · `privacy.html` · Privacy policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 219 | a · `service.html` · Terms of service | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/home.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 27 | a · `#main-content` · Skip to content | BLOCKED · chưa kiểm tra riêng qua UI |
| 30 | a · `home.html` · KDAI home | BLOCKED · chưa kiểm tra riêng qua UI |
| 35 | button · `button` · Platform | BLOCKED · chưa kiểm tra riêng qua UI |
| 39 | a · `#features` · Document Intelligence Explore KDAI's evidence-first document tooling. | BLOCKED · chưa kiểm tra riêng qua UI |
| 43 | a · `signIn.html` · Annotation workspace Open the shared annotation workspace. | BLOCKED · chưa kiểm tra riêng qua UI |
| 47 | a · `#workflow` · Review & consensus See how experts and models resolve differences. | BLOCKED · chưa kiểm tra riêng qua UI |
| 54 | button · `button` · Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 58 | a · `team.html` · Team Meet the people behind KDAI's applied research. | BLOCKED · chưa kiểm tra riêng qua UI |
| 62 | a · `researchpaper.html` · Publications Read papers, methods, and empirical findings. | BLOCKED · chưa kiểm tra riêng qua UI |
| 66 | a · `researchtasks.html` · Research studies View the lab's research studies. | BLOCKED · chưa kiểm tra riêng qua UI |
| 70 | a · `#about` · Benchmarks VN-CorpBench, FinIE-LLM, and more. | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | a · `#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 77 | a · `#about` · About | BLOCKED · chưa kiểm tra riêng qua UI |
| 80 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 81 | button · `homeMenuToggle` · Open navigation | BLOCKED · chưa kiểm tra riêng qua UI |
| 93 | a · `signIn.html` · Open workspace ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 94 | a · `#workflow` · See how it works ↓ | BLOCKED · chưa kiểm tra riêng qua UI |
| 119 | a · `#features` · Explore the platform → | BLOCKED · chưa kiểm tra riêng qua UI |
| 120 | a · `#workflow` · See how it works → | BLOCKED · chưa kiểm tra riêng qua UI |
| 121 | a · `team.html` · Meet the team & research → | BLOCKED · chưa kiểm tra riêng qua UI |
| 131 | a · `team.html` · Meet the team & research ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 187 | a · `researchtasks.html` · View research studies ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 197 | a · `signIn.html` · Access Research Workspace ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 300 | a · `researchpaper.html` · Explore research papers & publications ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 301 | a · `contactus.html#contactForm` · Request benchmark access ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 313 | a · `signIn.html` · Open workspace ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 314 | a · `researchpaper.html` · Browse research papers ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 322 | a · `home.html` · KDAI home | BLOCKED · chưa kiểm tra riêng qua UI |
| 326 | a · `contactus.html#contactForm` · Contact KDAI Lab @ | BLOCKED · chưa kiểm tra riêng qua UI |
| 327 | a · `https://github.com/QKhang17/AAIRLAB` · KDAI Lab on GitHub GH | BLOCKED · chưa kiểm tra riêng qua UI |
| 330 | a · `#features` · Features | BLOCKED · chưa kiểm tra riêng qua UI |
| 330 | a · `#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 330 | a · `signIn.html` · Workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 331 | a · `#about` · About KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 331 | a · `team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 331 | a · `researchtasks.html` · Research studies | BLOCKED · chưa kiểm tra riêng qua UI |
| 331 | a · `researchpaper.html` · Research papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 331 | a · `contactus.html` · Contact us | BLOCKED · chưa kiểm tra riêng qua UI |
| 334 | a · `contactus.html#contactForm` · Send an inquiry | BLOCKED · chưa kiểm tra riêng qua UI |
| 338 | a · `privacy.html` · Privacy policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 338 | a · `service.html` · Terms of service | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/privacy.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 25 | a · `home.html` · KDAI Lab home | BLOCKED · chưa kiểm tra riêng qua UI |
| 29 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 66 | a · `#section-1` · 01 Information We Collect arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 75 | a · `#section-2` · 02 How We Use Information arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 84 | a · `#section-3` · 03 Cookies & Local Storage arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 93 | a · `#section-4` · 04 Data Sharing & Transfers arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 102 | a · `#section-5` · 05 Data Security arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 111 | a · `#section-6` · 06 Data Retention arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 120 | a · `#section-7` · 07 Your Rights & Choices arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 129 | a · `#section-8` · 08 Policy Changes & Revisions arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 138 | a · `#section-9` · 09 Contact Institutional Team arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 702 | a · `contactus.html` · Contact KDAI arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 727 | a · `contactus.html` · Contact KDAI Lab alternate_email | BLOCKED · chưa kiểm tra riêng qua UI |
| 729 | a · `home.html` · KDAI Lab home language | BLOCKED · chưa kiểm tra riêng qua UI |
| 738 | a · `../Home/researchpaper.html` · Research Papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 740 | a · `../Home/team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 742 | a · `../Home/privacy.html` · Privacy Policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 744 | a · `../Home/service.html` · Terms of Service | BLOCKED · chưa kiểm tra riêng qua UI |
| 746 | a · `../Home/contactus.html` · Contact Us | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/researchpaper.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 31 | a · `#main-content` · Skip to content | BLOCKED · chưa kiểm tra riêng qua UI |
| 36 | a · `home.html` · KDAI Lab home | BLOCKED · chưa kiểm tra riêng qua UI |
| 41 | button · `button` · Platform | BLOCKED · chưa kiểm tra riêng qua UI |
| 45 | a · `home.html#features` · Document Intelligence Explore KDAI's evidence-first document tooling. | BLOCKED · chưa kiểm tra riêng qua UI |
| 49 | a · `signIn.html` · Annotation workspace Open the shared annotation workspace. | BLOCKED · chưa kiểm tra riêng qua UI |
| 53 | a · `home.html#workflow` · Review & consensus See how experts and models resolve differences. | BLOCKED · chưa kiểm tra riêng qua UI |
| 60 | button · `button` · Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 64 | a · `team.html` · Team Meet the people behind KDAI's applied research. | BLOCKED · chưa kiểm tra riêng qua UI |
| 68 | a · `researchpaper.html` · Publications Read papers, methods, and empirical findings. | BLOCKED · chưa kiểm tra riêng qua UI |
| 72 | a · `researchtasks.html` · Research studies View the lab's research studies. | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | a · `home.html#about` · Benchmarks VN-CorpBench, FinIE-LLM, and more. | BLOCKED · chưa kiểm tra riêng qua UI |
| 82 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 83 | a · `home.html#about` · About | BLOCKED · chưa kiểm tra riêng qua UI |
| 86 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 87 | button · `homeMenuToggle` · Open navigation | BLOCKED · chưa kiểm tra riêng qua UI |
| 112 | a · `contactus.html` · Contact the lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 123 | select · `publicationYearFilter` · Filter publications by year | BLOCKED · chưa kiểm tra riêng qua UI |
| 151 | a · `home.html` · KDAI Lab home KDAI Lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 155 | a · `contactus.html#contactForm` · Contact KDAI Lab @ | BLOCKED · chưa kiểm tra riêng qua UI |
| 156 | a · `https://github.com/QKhang17/AAIRLAB` · KDAI Lab on GitHub GH | BLOCKED · chưa kiểm tra riêng qua UI |
| 159 | a · `home.html#features` · Features | BLOCKED · chưa kiểm tra riêng qua UI |
| 159 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 159 | a · `signIn.html` · Workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 160 | a · `home.html#about` · About KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 160 | a · `team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 160 | a · `researchpaper.html` · Research papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 160 | a · `contactus.html` · Contact us | BLOCKED · chưa kiểm tra riêng qua UI |
| 163 | a · `contactus.html#contactForm` · Send an inquiry | BLOCKED · chưa kiểm tra riêng qua UI |
| 167 | a · `privacy.html` · Privacy policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 167 | a · `service.html` · Terms of service | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/researchtasks.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 29 | a · `#main-content` · Skip to content | BLOCKED · chưa kiểm tra riêng qua UI |
| 34 | a · `home.html` · KDAI Lab home | BLOCKED · chưa kiểm tra riêng qua UI |
| 39 | button · `button` · Platform | BLOCKED · chưa kiểm tra riêng qua UI |
| 43 | a · `home.html#features` · Document Intelligence Explore KDAI's evidence-first document tooling. | BLOCKED · chưa kiểm tra riêng qua UI |
| 47 | a · `signIn.html` · Annotation workspace Open the shared annotation workspace. | BLOCKED · chưa kiểm tra riêng qua UI |
| 51 | a · `home.html#workflow` · Review & consensus See how experts and models resolve differences. | BLOCKED · chưa kiểm tra riêng qua UI |
| 58 | button · `button` · Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 62 | a · `team.html` · Team Meet the people behind KDAI's applied research. | BLOCKED · chưa kiểm tra riêng qua UI |
| 66 | a · `researchpaper.html` · Publications Read papers, methods, and empirical findings. | BLOCKED · chưa kiểm tra riêng qua UI |
| 70 | a · `researchtasks.html` · Research studies View the lab's research studies. | BLOCKED · chưa kiểm tra riêng qua UI |
| 74 | a · `home.html#about` · Benchmarks VN-CorpBench, FinIE-LLM, and more. | BLOCKED · chưa kiểm tra riêng qua UI |
| 80 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 81 | a · `home.html#about` · About | BLOCKED · chưa kiểm tra riêng qua UI |
| 84 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 85 | button · `homeMenuToggle` · Open navigation | BLOCKED · chưa kiểm tra riêng qua UI |
| 105 | a · `team.html` · Meet the research team ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 106 | a · `home.html` · Back to home ↗ | BLOCKED · chưa kiểm tra riêng qua UI |
| 117 | a · `home.html` · KDAI Lab home KDAI Lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 121 | a · `contactus.html#contactForm` · Contact KDAI Lab @ | BLOCKED · chưa kiểm tra riêng qua UI |
| 122 | a · `https://github.com/QKhang17/AAIRLAB` · KDAI Lab on GitHub GH | BLOCKED · chưa kiểm tra riêng qua UI |
| 125 | a · `home.html#features` · Features | BLOCKED · chưa kiểm tra riêng qua UI |
| 125 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 125 | a · `signIn.html` · Workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `home.html#about` · About KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `researchtasks.html` · Research studies | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `researchpaper.html` · Research papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `contactus.html` · Contact us | BLOCKED · chưa kiểm tra riêng qua UI |
| 129 | a · `contactus.html#contactForm` · Send an inquiry | BLOCKED · chưa kiểm tra riêng qua UI |
| 133 | a · `privacy.html` · Privacy policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 133 | a · `service.html` · Terms of service | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/service.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 32 | a · `home.html` · KDAI Lab home | BLOCKED · chưa kiểm tra riêng qua UI |
| 36 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 71 | a · `#section-01` · 01. Acceptance of Terms §01 | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | a · `#section-02` · 02. Use of the Service §02 | BLOCKED · chưa kiểm tra riêng qua UI |
| 81 | a · `#section-03` · 03. Accounts & Authentication §03 | BLOCKED · chưa kiểm tra riêng qua UI |
| 86 | a · `#section-04` · 04. Research and Content §04 | BLOCKED · chưa kiểm tra riêng qua UI |
| 91 | a · `#section-05` · 05. User Responsibilities §05 | BLOCKED · chưa kiểm tra riêng qua UI |
| 96 | a · `#section-06` · 06. Intellectual Property & Licenses §06 | BLOCKED · chưa kiểm tra riêng qua UI |
| 101 | a · `#section-07` · 07. Privacy & Data Handling §07 | BLOCKED · chưa kiểm tra riêng qua UI |
| 106 | a · `#section-08` · 08. Availability & Performance §08 | BLOCKED · chưa kiểm tra riêng qua UI |
| 111 | a · `#section-09` · 09. Changes to These Terms §09 | BLOCKED · chưa kiểm tra riêng qua UI |
| 116 | a · `#section-10` · 10. Contact & Inquiries §10 | BLOCKED · chưa kiểm tra riêng qua UI |
| 123 | button · `button` · print Print Terms Document | BLOCKED · chưa kiểm tra riêng qua UI |
| 129 | a · `privacy.html` · verified_user Privacy Policy Charter | BLOCKED · chưa kiểm tra riêng qua UI |
| 394 | a · `privacy.html` · Read Privacy Policy arrow_forward | BLOCKED · chưa kiểm tra riêng qua UI |
| 476 | a · `contactus.html#contactForm` · Send an inquiry | BLOCKED · chưa kiểm tra riêng qua UI |
| 481 | a · `contactus.html` · Contact KDAI mail | BLOCKED · chưa kiểm tra riêng qua UI |
| 535 | a · `contactus.html` · Contact KDAI Lab alternate_email | BLOCKED · chưa kiểm tra riêng qua UI |
| 537 | a · `home.html` · KDAI Lab home language | BLOCKED · chưa kiểm tra riêng qua UI |
| 545 | a · `../Home/researchpaper.html` · Research Papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 547 | a · `../Home/team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 549 | a · `../Home/privacy.html` · Privacy Policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 551 | a · `../Home/service.html` · Terms of Service | BLOCKED · chưa kiểm tra riêng qua UI |
| 553 | a · `../Home/contactus.html` · Contact Us | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/signIn.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 22 | a · `home.html` · KDAI Lab home KDAI Lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 29 | form · `loginForm` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 32 | input · `username` · Enter your username | BLOCKED · chưa kiểm tra riêng qua UI |
| 37 | input · `password` · Enter your password | BLOCKED · chưa kiểm tra riêng qua UI |
| 38 | button · `passwordToggle` · Show password Show | BLOCKED · chưa kiểm tra riêng qua UI |
| 42 | button · `submit` · Sign in → | BLOCKED · chưa kiểm tra riêng qua UI |
| 46 | a · `home.html` · ← Back to home | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Home/team.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 26 | a · `#main-content` · Skip to content | BLOCKED · chưa kiểm tra riêng qua UI |
| 29 | a · `home.html` · KDAI Lab home | BLOCKED · chưa kiểm tra riêng qua UI |
| 34 | button · `button` · Platform | BLOCKED · chưa kiểm tra riêng qua UI |
| 38 | a · `home.html#features` · Document Intelligence Explore KDAI's evidence-first document tooling. | BLOCKED · chưa kiểm tra riêng qua UI |
| 42 | a · `signIn.html` · Annotation workspace Open the shared annotation workspace. | BLOCKED · chưa kiểm tra riêng qua UI |
| 46 | a · `home.html#workflow` · Review & consensus See how experts and models resolve differences. | BLOCKED · chưa kiểm tra riêng qua UI |
| 53 | button · `button` · Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 57 | a · `team.html` · Team Meet the people behind KDAI's applied research. | BLOCKED · chưa kiểm tra riêng qua UI |
| 61 | a · `researchpaper.html` · Publications Read papers, methods, and empirical findings. | BLOCKED · chưa kiểm tra riêng qua UI |
| 65 | a · `researchtasks.html` · Research studies View the lab's research studies. | BLOCKED · chưa kiểm tra riêng qua UI |
| 69 | a · `home.html#about` · Benchmarks VN-CorpBench, FinIE-LLM, and more. | BLOCKED · chưa kiểm tra riêng qua UI |
| 75 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | a · `home.html#about` · About | BLOCKED · chưa kiểm tra riêng qua UI |
| 79 | a · `signIn.html` · Open workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 80 | button · `homeMenuToggle` · Open navigation | BLOCKED · chưa kiểm tra riêng qua UI |
| 179 | a · `https://www.linkedin.com/in/nh%C6%B0-nguy%E1%BB%85n-b8967941a` · Professional profile | BLOCKED · chưa kiểm tra riêng qua UI |
| 308 | a · `home.html` · KDAI Lab home KDAI Lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 312 | a · `contactus.html#contactForm` · Contact KDAI Lab @ | BLOCKED · chưa kiểm tra riêng qua UI |
| 313 | a · `https://github.com/QKhang17/AAIRLAB` · KDAI Lab on GitHub GH | BLOCKED · chưa kiểm tra riêng qua UI |
| 316 | a · `home.html#features` · Features | BLOCKED · chưa kiểm tra riêng qua UI |
| 316 | a · `home.html#workflow` · How it works | BLOCKED · chưa kiểm tra riêng qua UI |
| 316 | a · `signIn.html` · Workspace | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | a · `home.html#about` · About KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | a · `team.html` · Team & Research | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | a · `researchpaper.html` · Research papers | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | a · `contactus.html` · Contact us | BLOCKED · chưa kiểm tra riêng qua UI |
| 320 | a · `contactus.html#contactForm` · Send an inquiry | BLOCKED · chưa kiểm tra riêng qua UI |
| 324 | a · `privacy.html` · Privacy policy | BLOCKED · chưa kiểm tra riêng qua UI |
| 324 | a · `service.html` · Terms of service | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Manager/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 31 | a · `../../HTML/Manager/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 32 | a · `../../HTML/Manager/UserManagement.html` · group Users | BLOCKED · chưa kiểm tra riêng qua UI |
| 33 | a · `../../HTML/Manager/DocumentManagement.html` · description Documents | BLOCKED · chưa kiểm tra riêng qua UI |
| 34 | a · `../../HTML/Manager/Session.html` · smart_toy Sessions | BLOCKED · chưa kiểm tra riêng qua UI |
| 35 | a · `../../HTML/Manager/Statistics.html` · monitoring Statistics | BLOCKED · chưa kiểm tra riêng qua UI |
| 39 | select · `managerTimeFilter` · Time range | BLOCKED · chưa kiểm tra riêng qua UI |
| 39 | button · `managerRefresh` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |
| 47 | a · `../../HTML/Manager/Session.html` · View Detailed Logs | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Manager/DocumentManagement.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 59 | a · `../../HTML/Manager/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | a · `../../HTML/Manager/UserManagement.html` · group User | BLOCKED · chưa kiểm tra riêng qua UI |
| 93 | a · `../../HTML/Manager/DocumentManagement.html` · description Document | BLOCKED · chưa kiểm tra riêng qua UI |
| 109 | a · `../../HTML/Manager/Session.html` · smart_toy Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 126 | a · `../../HTML/Manager/Statistics.html` · monitoring Statistics | BLOCKED · chưa kiểm tra riêng qua UI |
| 177 | input · `text` · Search documents… | BLOCKED · chưa kiểm tra riêng qua UI |
| 184 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 196 | input · `documentInput` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 198 | button · `uploadDocumentsButton` · upload_file Upload Document | PASS · mở biểu mẫu hoặc kích hoạt chọn tệp |
| 212 | button · `saveDocumentsButton` · save Save | BLOCKED · chưa kiểm tra riêng qua UI |
| 281 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 297 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 308 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 319 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 330 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 341 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 352 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 363 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Manager/Session.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 117 | a · `../../HTML/Manager/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 134 | a · `../../HTML/Manager/UserManagement.html` · group User | BLOCKED · chưa kiểm tra riêng qua UI |
| 151 | a · `../../HTML/Manager/DocumentManagement.html` · description Document | BLOCKED · chưa kiểm tra riêng qua UI |
| 168 | a · `../../HTML/Manager/Session.html` · smart_toy Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 184 | a · `../../HTML/Manager/Statistics.html` · monitoring Statistics | BLOCKED · chưa kiểm tra riêng qua UI |
| 235 | input · `sessionSearch` · Search sessions… | BLOCKED · chưa kiểm tra riêng qua UI |
| 247 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 255 | button · `button` · add New Session | PASS · mở biểu mẫu hoặc kích hoạt chọn tệp |
| 329 | button · `button` · add Create First Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 348 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 364 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 375 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 386 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 397 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 408 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 419 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 430 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 473 | button · `button` · Close session dialog close | BLOCKED · chưa kiểm tra riêng qua UI |
| 503 | input · `sessionName` · e.g. Economic Report Annotation Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 520 | textarea · `` · Briefly describe the purpose of this session... | BLOCKED · chưa kiểm tra riêng qua UI |
| 566 | input · `text` · Search documents... | BLOCKED · chưa kiểm tra riêng qua UI |
| 574 | button · `button` · Select All | BLOCKED · chưa kiểm tra riêng qua UI |
| 627 | input · `sessionModelSearch` · Search AI models... | BLOCKED · chưa kiểm tra riêng qua UI |
| 635 | button · `button` · Select All | BLOCKED · chưa kiểm tra riêng qua UI |
| 688 | input · `text` · Search users... | BLOCKED · chưa kiểm tra riêng qua UI |
| 696 | button · `button` · Select All | BLOCKED · chưa kiểm tra riêng qua UI |
| 737 | input · `sessionStartDate` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 762 | input · `sessionDueDate` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 786 | button · `button` · Cancel | BLOCKED · chưa kiểm tra riêng qua UI |
| 795 | button · `sessionModalSave` · Create Session | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Manager/Statistics.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 24 | a · `../../HTML/Manager/Dashboard.html` · Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 24 | a · `../../HTML/Manager/UserManagement.html` · Users | BLOCKED · chưa kiểm tra riêng qua UI |
| 24 | a · `../../HTML/Manager/DocumentManagement.html` · Documents | BLOCKED · chưa kiểm tra riêng qua UI |
| 24 | a · `../../HTML/Manager/Session.html` · Sessions | BLOCKED · chưa kiểm tra riêng qua UI |
| 24 | a · `../../HTML/Manager/Statistics.html` · Statistics | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/Manager/UserManagement.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 52 | input · `text` · Search.. | BLOCKED · chưa kiểm tra riêng qua UI |
| 65 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 78 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 86 | button · `button` · add New User | PASS · mở biểu mẫu hoặc kích hoạt chọn tệp |
| 160 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 176 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 187 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 198 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 209 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 220 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 231 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 242 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 277 | button · `button` · Close user dialog close | BLOCKED · chưa kiểm tra riêng qua UI |
| 290 | input · `text` · e.g. John | BLOCKED · chưa kiểm tra riêng qua UI |
| 297 | input · `text` · e.g. Doe | BLOCKED · chưa kiểm tra riêng qua UI |
| 307 | input · `email` · john.doe@aair.lab | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 330 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 348 | button · `button` · Password regeneration is not available yet refresh Regenerate | BLOCKED · chưa kiểm tra riêng qua UI |
| 354 | input · `text` · KDAI-992-KXL-551 | BLOCKED · chưa kiểm tra riêng qua UI |
| 357 | button · `button` · Copy is not available yet content_copy | BLOCKED · chưa kiểm tra riêng qua UI |
| 363 | input · `resetCheck` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 373 | button · `button` · Cancel | BLOCKED · chưa kiểm tra riêng qua UI |
| 378 | button · `submit` · Create | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/AILabeling/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 53 | button · `refreshDashboard` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |
| 79 | a · `ViewAll.html` · View all tasks → | BLOCKED · chưa kiểm tra riêng qua UI |
| 86 | dialog · `manualSessionDialog` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 87 | button · `button` · Close × | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/AILabeling/Prompt.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 108 | a · `../../User/AILabeling/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 119 | a · `../../User/AILabeling/ViewAll.html` · list_alt My Tasks | BLOCKED · chưa kiểm tra riêng qua UI |
| 130 | a · `../../User/AILabeling/Task.html` · play_circle Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 141 | a · `../../User/AILabeling/Prompt.html` · description Prompt | BLOCKED · chưa kiểm tra riêng qua UI |
| 192 | input · `text` · Search ... | BLOCKED · chưa kiểm tra riêng qua UI |
| 209 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 217 | button · `promptNewButton` · add New Prompt | PASS · mở biểu mẫu hoặc kích hoạt chọn tệp |
| 385 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 401 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 412 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 423 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 434 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 445 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 456 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 467 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 511 | button · `button` · Close prompt dialog close | BLOCKED · chưa kiểm tra riêng qua UI |
| 536 | input · `text` · e.g. Financial Document Extraction | BLOCKED · chưa kiểm tra riêng qua UI |
| 550 | textarea · `` · Describe what this prompt is used for... | BLOCKED · chưa kiểm tra riêng qua UI |
| 567 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 588 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 629 | textarea · `` · Enter your AI prompt... | BLOCKED · chưa kiểm tra riêng qua UI |
| 644 | button · `button` · Cancel | BLOCKED · chưa kiểm tra riêng qua UI |
| 653 | button · `submit` · Create Prompt | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/AILabeling/Task.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 59 | a · `../../User/AILabeling/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 70 | a · `../../User/AILabeling/ViewAll.html` · list_alt My Tasks | BLOCKED · chưa kiểm tra riêng qua UI |
| 81 | a · `../../User/AILabeling/Task.html` · play_circle Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 91 | a · `../../User/AILabeling/Prompt.html` · description Prompt | BLOCKED · chưa kiểm tra riêng qua UI |
| 147 | select · `` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 159 | button · `runAiButton` · Run AI | BLOCKED · chưa kiểm tra riêng qua UI |
| 165 | button · `taskSaveButton` · Save Save | BLOCKED · chưa kiểm tra riêng qua UI |
| 171 | button · `button` · Submit Task | BLOCKED · chưa kiểm tra riêng qua UI |
| 193 | input · `selectAll` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 205 | button · `button` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 296 | select · `aiPromptSelect` ·  | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/AILabeling/ViewAll.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 118 | a · `../../User/AILabeling/Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 129 | a · `../../User/AILabeling/ViewAll.html` · list_alt My Tasks | BLOCKED · chưa kiểm tra riêng qua UI |
| 137 | a · `../../User/AILabeling/Task.html` · play_circle Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 148 | a · `../../User/AILabeling/Prompt.html` · description Prompt | BLOCKED · chưa kiểm tra riêng qua UI |
| 200 | input · `taskSearch` · Search tasks… | BLOCKED · chưa kiểm tra riêng qua UI |
| 217 | select · `taskSessionFilter` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 317 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 333 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 344 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 355 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 366 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 377 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 388 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 399 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/Basic/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 24 | a · `Dashboard.html` · Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 25 | button · `basicLogout` · Log out Log out | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualLabeling/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 52 | button · `continueLastSession` · play_arrow Continue Last Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 63 | button · `refreshDashboard` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |
| 89 | a · `ViewAll.html` · View all tasks → | BLOCKED · chưa kiểm tra riêng qua UI |
| 96 | dialog · `manualSessionDialog` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 97 | button · `button` · Close × | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualLabeling/navbar.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 2 | a · `Dashboard.html` · KDAI Lab - Dashboard KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 7 | a · `Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 8 | a · `ViewAll.html` · list_alt My Tasks | BLOCKED · chưa kiểm tra riêng qua UI |
| 9 | a · `Task.html` · edit_note Session | BLOCKED · chưa kiểm tra riêng qua UI |
| 14 | button · `button` · Log out of the system Log out | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualLabeling/Task.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 66 | select · `manualAiModel` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 70 | button · `taskSaveButton` · Save Save | BLOCKED · chưa kiểm tra riêng qua UI |
| 71 | button · `button` · Submit Task Submit Task | BLOCKED · chưa kiểm tra riêng qua UI |
| 84 | button · `button` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 109 | button · `button` · Fit width width_normal | BLOCKED · chưa kiểm tra riêng qua UI |
| 110 | button · `button` · Fit page fit_screen | BLOCKED · chưa kiểm tra riêng qua UI |
| 111 | button · `button` · Rotate page rotate_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 112 | button · `button` · Search in document search | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualLabeling/ViewAll.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 141 | input · `taskSearch` · Search tasks… | BLOCKED · chưa kiểm tra riêng qua UI |
| 142 | select · `taskSessionFilter` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 143 | select · `taskStatusFilter` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 144 | select · `taskSortSelect` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 221 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 237 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 248 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 259 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 270 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 281 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 292 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 303 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualReview/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 35 | a · `Dashboard.html` · KDAI Lab - Dashboard KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 40 | a · `Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 41 | a · `ViewAll.html` · list_alt Review Queue | BLOCKED · chưa kiểm tra riêng qua UI |
| 46 | button · `button` · Log out of the system Log out | BLOCKED · chưa kiểm tra riêng qua UI |
| 53 | button · `button` · Review metrics cover all time. All Time | BLOCKED · chưa kiểm tra riêng qua UI |
| 54 | button · `reviewDashboardRefresh` · Refresh | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualReview/Task.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 44 | a · `Dashboard.html` · KDAI Lab - Dashboard KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 45 | a · `Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 45 | a · `ViewAll.html` · list_alt Review Queue | BLOCKED · chưa kiểm tra riêng qua UI |
| 46 | button · `logoutButton` · Log out Log out | BLOCKED · chưa kiểm tra riêng qua UI |
| 48 | button · `saveReviewButton` · save Save Review | BLOCKED · chưa kiểm tra riêng qua UI |
| 48 | button · `approveButton` · Resolve all fields to approve task_alt Approve Review | BLOCKED · chưa kiểm tra riêng qua UI |
| 49 | button · `sidebarToggle` · Collapse task documents chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 51 | button · `button` · Previous page chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 51 | button · `button` · Next page chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 51 | button · `button` · Zoom in add | BLOCKED · chưa kiểm tra riêng qua UI |
| 51 | button · `button` · Zoom out remove | BLOCKED · chưa kiểm tra riêng qua UI |
| 52 | input · `differencesOnly` ·  | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ManualReview/ViewAll.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 51 | a · `Dashboard.html` · KDAI Lab - Dashboard KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 56 | a · `Dashboard.html` · dashboard Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 57 | a · `ViewAll.html` · list_alt Review Queue | BLOCKED · chưa kiểm tra riêng qua UI |
| 62 | button · `button` · Log out of the system Log out | BLOCKED · chưa kiểm tra riêng qua UI |
| 82 | input · `reviewQueueSearch` · Search tasks… | BLOCKED · chưa kiểm tra riêng qua UI |
| 99 | select · `reviewQueueSession` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 107 | select · `reviewQueueStatus` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 242 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 258 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 269 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 280 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 291 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 302 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 313 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 324 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ResultAnalysis/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 30 | select · `analystRangeSelect` · Time range | BLOCKED · chưa kiểm tra riêng qua UI |
| 31 | button · `analystRefresh` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ResultAnalysis/navbar.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 2 | a · `Dashboard.html` · KDAI Lab - Dashboard KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 6 | button · `button` · Open navigation Menu | BLOCKED · chưa kiểm tra riêng qua UI |
| 8 | a · `Dashboard.html` · Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 9 | a · `ViewAll.html` · Task List | BLOCKED · chưa kiểm tra riêng qua UI |
| 10 | a · `Task.html` · Analysis | BLOCKED · chưa kiểm tra riêng qua UI |
| 18 | button · `raLogout` · Log out of the system Log out | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ResultAnalysis/Task.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 27 | a · `Dashboard.html` · KDAI Lab - Dashboard KDAI | BLOCKED · chưa kiểm tra riêng qua UI |
| 33 | a · `Dashboard.html` · Dashboard | BLOCKED · chưa kiểm tra riêng qua UI |
| 34 | a · `ViewAll.html` · Task List | BLOCKED · chưa kiểm tra riêng qua UI |
| 35 | a · `Task.html` · Analysis | BLOCKED · chưa kiểm tra riêng qua UI |
| 44 | button · `raLogout` · Log out Log out | BLOCKED · chưa kiểm tra riêng qua UI |
| 59 | select · `raTaskSelect` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 61 | button · `raAnalyze` · compare Analyze | BLOCKED · chưa kiểm tra riêng qua UI |
| 65 | button · `raCompleteAnalysis` · task_alt Complete Analysis | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | button · `raToggleDocuments` · Collapse document list chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 107 | select · `raModelA` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 120 | select · `raModelB` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 139 | button · `raCloseNote` · Close note close | BLOCKED · chưa kiểm tra riêng qua UI |
| 147 | textarea · `raCorrectionPrompt` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 149 | button · `raRunCorrection` · refresh Run correction | BLOCKED · chưa kiểm tra riêng qua UI |
| 157 | textarea · `raOriginalPrompt` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 159 | button · `raImprovePrompt` · edit_note Improve original prompt | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/ResultAnalysis/ViewAll.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 59 | input · `taskSearch` · Search tasks... | BLOCKED · chưa kiểm tra riêng qua UI |
| 76 | select · `sessionFilter` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 84 | select · `statusFilter` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 212 | button · `button` · chevron_left | BLOCKED · chưa kiểm tra riêng qua UI |
| 228 | button · `button` · 1 | BLOCKED · chưa kiểm tra riêng qua UI |
| 239 | button · `button` · 2 | BLOCKED · chưa kiểm tra riêng qua UI |
| 250 | button · `button` · 3 | BLOCKED · chưa kiểm tra riêng qua UI |
| 261 | button · `button` · 4 | BLOCKED · chưa kiểm tra riêng qua UI |
| 272 | button · `button` · 5 | BLOCKED · chưa kiểm tra riêng qua UI |
| 283 | button · `button` · 6 | BLOCKED · chưa kiểm tra riêng qua UI |
| 294 | button · `button` · chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/Terminology/BaseManagement.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 82 | form · `termForm` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 85 | input · `termName` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 95 | input · `termAbbreviation` · Optional | BLOCKED · chưa kiểm tra riêng qua UI |
| 105 | input · `termCategory` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 116 | textarea · `termDefinition` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 128 | input · `` · Add a synonym | BLOCKED · chưa kiểm tra riêng qua UI |
| 140 | input · `` · Add a related term | BLOCKED · chưa kiểm tra riêng qua UI |
| 151 | textarea · `termExample` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 161 | select · `termStatusEnhanced` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 173 | button · `termCancel` · Cancel | BLOCKED · chưa kiểm tra riêng qua UI |
| 181 | button · `` · Save Term | BLOCKED · chưa kiểm tra riêng qua UI |
| 202 | select · `historyUser` ·  | BLOCKED · chưa kiểm tra riêng qua UI |
| 209 | select · `historyTerm` ·  | BLOCKED · chưa kiểm tra riêng qua UI |

## `frontend/mpa/main/HTML/User/Terminology/Dashboard.html`

| Dòng | Điều khiển | Kết quả |
|---:|---|---|
| 57 | select · `dashboardRange` · Time range | BLOCKED · chưa kiểm tra riêng qua UI |
| 65 | button · `dashboardRefresh` · refresh Refresh | BLOCKED · chưa kiểm tra riêng qua UI |
| 164 | button · `viewAllTerms` · View All chevron_right | BLOCKED · chưa kiểm tra riêng qua UI |
| 195 | button · `viewTerminologyCategories` · View all categories | BLOCKED · chưa kiểm tra riêng qua UI |

## Điểm tạo điều khiển động

| Nguồn | Kết quả |
|---|---|
| `frontend/mpa/main/JavaScript/adminLogView.js:20` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/contact.js:78` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/contact.js:79` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/contact.js:82` \| submit | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/contact.js:83` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/contact.js:86` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/greeting.js:29` \| DOMContentLoaded | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/guidelineModal.js:10` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/guidelineModal.js:27` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/guidelineModal.js:28` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/guidelineModal.js:29` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/guidelineModal.js:30` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:13` \| scroll | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:52` \| mouseenter | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:59` \| mouseleave | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:63` \| focusin | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:70` \| focusout | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:76` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:83` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:99` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:103` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:107` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:114` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:131` \| resize | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:175` \| scroll | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/home.js:176` \| resize | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:79` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:88` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:102` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:130` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:135` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:138` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/language.js:166` \| DOMContentLoaded | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualNavbar.js:22` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:175` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:179` \| beforeunload | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:199` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:200` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:291` \| button, pointerdown, pointermove, pointerup, pointercancel, keydown, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:293` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:302` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:307` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:315` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:321` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:322` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:323` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:324` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:347` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:348` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/manualReview.js:357` \| pagehide | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:8` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:25` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:30` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:37` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/navbar.js:93` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/navbar.js:97` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/navbar.js:104` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/navbar.js:112` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/PDF_View.js:16` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/permissionManagement.js:89` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/permissionManagement.js:91` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/permissionManagement.js:94` \| click, change, change, change, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/permissionManagement.js:102` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/permissionManagement.js:152` \| input, input, click, click, change, click, click, click, click, click, click, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/research.js:93` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisDashboard.js:72` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisDashboard.js:82` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisDashboard.js:83` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:35` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:47` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:60` \| input, change, change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:69` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:73` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/sessionCompletion.js:25` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/sessionCompletion.js:44` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/sessionCompletion.js:45` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/sessionHistory.js:176` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/sessionHistory.js:189` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/signIn.js:12` \| submit | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:36` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:37` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:122` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:127` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:56` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:60` \| button, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:61` \| keydown, blur | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:65` \| click, click, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:74` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:76` \| submit | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:113` \| click, click, input, change, change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:114` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:115` \| click, change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/timeTracking.js:60` \| visibilitychange | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/timeTracking.js:61` \| pagehide | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:176` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:217` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:248` \| pointerdown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:253` \| pointermove | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:256` \| pointerup | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:257` \| pointercancel | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:258` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:292` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:341` \| pointerdown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:347` \| pointermove | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:350` \| pointerup | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:354` \| pointercancel | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:355` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:362` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:497` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:521` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:538` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:543` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:588` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:700` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:728` \| beforeunload | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:731` \| dialog | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:734` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:735` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:756` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:766` \| button, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:769` \| close | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:802` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:898` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:899` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1046` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1051` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1056` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1062` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1066` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1103` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1108` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1111` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1118` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1404` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1405` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1406` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1462` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1463` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1464` \| input, change, change, change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1465` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1497` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1554` \| load | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1586` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1594` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1632` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1633` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1635` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1667` \| aair:pdf-pagechange | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1696` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1698` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1716` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1718` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1719` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1720` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1721` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1722` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1723` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1724` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1725` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1726` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1731` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1732` \| pagehide | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1734` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1794` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1819` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1820` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1846` \| dialog | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1852` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1856` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1858` \| textarea | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1863` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1865` \| select | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1867` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1876` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1877` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1878` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1922` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1926` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1937` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1938` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1939` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1940` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1941` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1948` \| click, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1949` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1950` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1976` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1977` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:1998` \| close | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2022` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2024` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2025` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2027` \| textarea | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2029` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2033` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2034` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2035` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2078` \| click, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2079` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2081` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2094` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2095` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2097` \| click, click, change, keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2098` \| input, input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2099` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2149` \| visibilitychange | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2150` \| pagehide | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2177` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2191` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2379` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2383` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2418` \| pagehide | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2432` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2479` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2481` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2513` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2566` \| input, change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2606` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2629` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2672` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2677` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2757` \| select | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2760` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2929` \| click, keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:2934` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:3004` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:3046` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:3047` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:3050` \| submit | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:3106` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspace.js:3141` \| button, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:158` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:188` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:193` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:199` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:200` \| click, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:201` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:202` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:207` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:212` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:213` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:233` \| click, click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:234` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:235` \| input | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:244` \| keydown | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:268` \| resize | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:334` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:344` \| change | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceShell.js:356` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceViews.js:15` \| button | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
| `frontend/mpa/main/JavaScript/workspaceViews.js:22` \| click | BLOCKED · cần dữ liệu và thao tác UI tương ứng |
