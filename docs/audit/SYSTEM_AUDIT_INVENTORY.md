# System audit source inventory

Static inventory of the current working tree. Dynamic controls are listed separately. Execution evidence is in SYSTEM_AUDIT_CHECKLIST.md.

## Screens and static controls

### `frontend/mpa/main/HTML/Admin/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 40 | a | `../../HTML/Admin/Dashboard.html` | KDAI Lab admin dashboard KDAI Lab Operations |  |
| 47 | a | `../../HTML/Admin/Dashboard.html` | dashboard Overview |  |
| 50 | a | `../../HTML/Admin/ManagerManagement.html` | group Users |  |
| 53 | a | `../../HTML/Admin/PermissionManagement.html` | security_update_good Permissions |  |
| 56 | a | `../../HTML/Admin/LogView.html` | history Audit logs |  |
| 59 | a | `../../HTML/Admin/SystemMonitoring.html` | monitoring System monitoring |  |
| 81 | select | `adminTimeFilter` | Time period |  |
| 82 | button | `button` | refresh Refresh | yes |
| 171 | input | `adminAuditSearch` | Search activities... |  |
| 174 | select | `adminAuditUser` | Filter by user |  |
| 174 | select | `adminAuditAction` | Filter by action |  |
| 174 | button | `button` | View Full Audit |  |

### `frontend/mpa/main/HTML/Admin/LogView.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 59 | input | `auditLogSearch` | Search ... |  |
| 76 | select | `` |  |  |
| 86 | select | `` |  |  |
| 94 | button | `clearRelatedActivities` | Clear related activity filter |  |
| 95 | button | `adminRefreshLog` | refresh Refresh | yes |
| 170 | button | `button` | chevron_left |  |
| 186 | button | `button` | 1 |  |
| 197 | button | `button` | 2 |  |
| 208 | button | `button` | 3 |  |
| 219 | button | `button` | 4 |  |
| 230 | button | `button` | 5 |  |
| 241 | button | `button` | 6 |  |
| 252 | button | `button` | chevron_right |  |
| 287 | button | `button` | Close log details close | yes |
| 295 | button | `viewRelatedActivities` | hub Filter by this resource |  |
| 300 | button | `button` | IP blocking is not available yet Block IP Temporarily |  |

### `frontend/mpa/main/HTML/Admin/ManagerManagement.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 56 | a | `../../HTML/Admin/Dashboard.html` | dashboard Dashboard |  |
| 73 | a | `../../HTML/Admin/ManagerManagement.html` | group Users |  |
| 89 | a | `../../HTML/Admin/PermissionManagement.html` | security_update_good Permission |  |
| 106 | a | `../../HTML/Admin/LogView.html` | history Audit Logs |  |
| 162 | input | `text` | Search users… |  |
| 179 | select | `` |  |  |
| 188 | select | `` |  |  |
| 198 | button | `button` | add New | yes |
| 268 | button | `button` | chevron_left |  |
| 284 | button | `button` | 1 |  |
| 295 | button | `button` | 2 |  |
| 306 | button | `button` | 3 |  |
| 317 | button | `button` | 4 |  |
| 328 | button | `button` | 5 |  |
| 339 | button | `button` | 6 |  |
| 350 | button | `button` | chevron_right |  |
| 383 | button | `button` | Close manager dialog close | yes |
| 397 | input | `text` | e.g. John |  |
| 404 | input | `text` | e.g. Doe |  |
| 414 | input | `email` | john.doe@aair.lab |  |
| 424 | select | `` |  |  |
| 438 | button | `button` | Cancel | yes |
| 443 | button | `submit` | Create |  |

### `frontend/mpa/main/HTML/Admin/PermissionManagement.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 28 | a | `../../HTML/Admin/Dashboard.html` | Dashboard |  |
| 30 | a | `../../HTML/Admin/ManagerManagement.html` | Users |  |
| 32 | a | `../../HTML/Admin/PermissionManagement.html` | Permission |  |
| 34 | a | `../../HTML/Admin/LogView.html` | Audit Logs |  |
| 43 | button | `permissionToolbarSave` | save Save Changes |  |

### `frontend/mpa/main/HTML/Admin/SystemMonitoring.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 53 | button | `button` | refresh Refresh | yes |

### `frontend/mpa/main/HTML/Admin/Task.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 13 | a | `Dashboard.html` | Admin Dashboard |  |

### `frontend/mpa/main/HTML/Home/contactus.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 31 | a | `#main-content` | Skip to content |  |
| 36 | a | `home.html` | KDAI Lab home |  |
| 41 | button | `button` | Platform |  |
| 45 | a | `home.html#features` | Document Intelligence Explore KDAI's evidence-first document tooling. |  |
| 49 | a | `signIn.html` | Annotation workspace Open the shared annotation workspace. |  |
| 53 | a | `home.html#workflow` | Review & consensus See how experts and models resolve differences. |  |
| 60 | button | `button` | Research |  |
| 64 | a | `team.html` | Team Meet the people behind KDAI's applied research. |  |
| 68 | a | `researchpaper.html` | Publications Read papers, methods, and empirical findings. |  |
| 72 | a | `researchtasks.html` | Research studies View the lab's research studies. |  |
| 76 | a | `home.html#about` | Benchmarks VN-CorpBench, FinIE-LLM, and more. |  |
| 82 | a | `home.html#workflow` | How it works |  |
| 83 | a | `home.html#about` | About |  |
| 86 | a | `signIn.html` | Open workspace |  |
| 87 | button | `homeMenuToggle` | Open navigation |  |
| 114 | a | `#contactForm` | Use the inquiry form below |  |
| 126 | a | `#contactForm` | Discuss Research → |  |
| 137 | a | `#contactForm` | FAQ & Inquiries → |  |
| 149 | form | `contactForm` |  |  |
| 153 | input | `fullName` | Enter your name |  |
| 157 | input | `emailAddress` | you@example.com |  |
| 161 | select | `inquiryType` |  |  |
| 170 | input | `subject` | What is your inquiry about? |  |
| 174 | textarea | `messageBody` | Write your message or project abstract... |  |
| 181 | button | `submitContactBtn` | Send message |  |
| 191 | button | `resetContactBtn` | Send another message |  |
| 203 | a | `home.html` | KDAI Lab home KDAI Lab |  |
| 207 | a | `#contactForm` | Contact KDAI Lab @ |  |
| 208 | a | `https://github.com/QKhang17/AAIRLAB` | KDAI Lab on GitHub GH |  |
| 211 | a | `home.html#features` | Features |  |
| 211 | a | `home.html#workflow` | How it works |  |
| 211 | a | `signIn.html` | Workspace |  |
| 212 | a | `home.html#about` | About KDAI |  |
| 212 | a | `team.html` | Team & Research |  |
| 212 | a | `researchpaper.html` | Research papers |  |
| 212 | a | `contactus.html` | Contact us |  |
| 215 | a | `#contactForm` | Send an inquiry |  |
| 219 | a | `privacy.html` | Privacy policy |  |
| 219 | a | `service.html` | Terms of service |  |

### `frontend/mpa/main/HTML/Home/home.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 27 | a | `#main-content` | Skip to content |  |
| 30 | a | `home.html` | KDAI home |  |
| 35 | button | `button` | Platform |  |
| 39 | a | `#features` | Document Intelligence Explore KDAI's evidence-first document tooling. |  |
| 43 | a | `signIn.html` | Annotation workspace Open the shared annotation workspace. |  |
| 47 | a | `#workflow` | Review & consensus See how experts and models resolve differences. |  |
| 54 | button | `button` | Research |  |
| 58 | a | `team.html` | Team Meet the people behind KDAI's applied research. |  |
| 62 | a | `researchpaper.html` | Publications Read papers, methods, and empirical findings. |  |
| 66 | a | `researchtasks.html` | Research studies View the lab's research studies. |  |
| 70 | a | `#about` | Benchmarks VN-CorpBench, FinIE-LLM, and more. |  |
| 76 | a | `#workflow` | How it works |  |
| 77 | a | `#about` | About |  |
| 80 | a | `signIn.html` | Open workspace |  |
| 81 | button | `homeMenuToggle` | Open navigation |  |
| 93 | a | `signIn.html` | Open workspace ↗ |  |
| 94 | a | `#workflow` | See how it works ↓ |  |
| 119 | a | `#features` | Explore the platform → |  |
| 120 | a | `#workflow` | See how it works → |  |
| 121 | a | `team.html` | Meet the team & research → |  |
| 131 | a | `team.html` | Meet the team & research ↗ |  |
| 187 | a | `researchtasks.html` | View research studies ↗ |  |
| 197 | a | `signIn.html` | Access Research Workspace ↗ |  |
| 300 | a | `researchpaper.html` | Explore research papers & publications ↗ |  |
| 301 | a | `contactus.html#contactForm` | Request benchmark access ↗ |  |
| 313 | a | `signIn.html` | Open workspace ↗ |  |
| 314 | a | `researchpaper.html` | Browse research papers ↗ |  |
| 322 | a | `home.html` | KDAI home |  |
| 326 | a | `contactus.html#contactForm` | Contact KDAI Lab @ |  |
| 327 | a | `https://github.com/QKhang17/AAIRLAB` | KDAI Lab on GitHub GH |  |
| 330 | a | `#features` | Features |  |
| 330 | a | `#workflow` | How it works |  |
| 330 | a | `signIn.html` | Workspace |  |
| 331 | a | `#about` | About KDAI |  |
| 331 | a | `team.html` | Team & Research |  |
| 331 | a | `researchtasks.html` | Research studies |  |
| 331 | a | `researchpaper.html` | Research papers |  |
| 331 | a | `contactus.html` | Contact us |  |
| 334 | a | `contactus.html#contactForm` | Send an inquiry |  |
| 338 | a | `privacy.html` | Privacy policy |  |
| 338 | a | `service.html` | Terms of service |  |

### `frontend/mpa/main/HTML/Home/privacy.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 25 | a | `home.html` | KDAI Lab home |  |
| 29 | a | `signIn.html` | Open workspace |  |
| 66 | a | `#section-1` | 01 Information We Collect arrow_forward |  |
| 75 | a | `#section-2` | 02 How We Use Information arrow_forward |  |
| 84 | a | `#section-3` | 03 Cookies & Local Storage arrow_forward |  |
| 93 | a | `#section-4` | 04 Data Sharing & Transfers arrow_forward |  |
| 102 | a | `#section-5` | 05 Data Security arrow_forward |  |
| 111 | a | `#section-6` | 06 Data Retention arrow_forward |  |
| 120 | a | `#section-7` | 07 Your Rights & Choices arrow_forward |  |
| 129 | a | `#section-8` | 08 Policy Changes & Revisions arrow_forward |  |
| 138 | a | `#section-9` | 09 Contact Institutional Team arrow_forward |  |
| 702 | a | `contactus.html` | Contact KDAI arrow_forward |  |
| 727 | a | `contactus.html` | Contact KDAI Lab alternate_email |  |
| 729 | a | `home.html` | KDAI Lab home language |  |
| 738 | a | `../Home/researchpaper.html` | Research Papers |  |
| 740 | a | `../Home/team.html` | Team & Research |  |
| 742 | a | `../Home/privacy.html` | Privacy Policy |  |
| 744 | a | `../Home/service.html` | Terms of Service |  |
| 746 | a | `../Home/contactus.html` | Contact Us |  |

### `frontend/mpa/main/HTML/Home/researchpaper.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 31 | a | `#main-content` | Skip to content |  |
| 36 | a | `home.html` | KDAI Lab home |  |
| 41 | button | `button` | Platform |  |
| 45 | a | `home.html#features` | Document Intelligence Explore KDAI's evidence-first document tooling. |  |
| 49 | a | `signIn.html` | Annotation workspace Open the shared annotation workspace. |  |
| 53 | a | `home.html#workflow` | Review & consensus See how experts and models resolve differences. |  |
| 60 | button | `button` | Research |  |
| 64 | a | `team.html` | Team Meet the people behind KDAI's applied research. |  |
| 68 | a | `researchpaper.html` | Publications Read papers, methods, and empirical findings. |  |
| 72 | a | `researchtasks.html` | Research studies View the lab's research studies. |  |
| 76 | a | `home.html#about` | Benchmarks VN-CorpBench, FinIE-LLM, and more. |  |
| 82 | a | `home.html#workflow` | How it works |  |
| 83 | a | `home.html#about` | About |  |
| 86 | a | `signIn.html` | Open workspace |  |
| 87 | button | `homeMenuToggle` | Open navigation |  |
| 112 | a | `contactus.html` | Contact the lab |  |
| 123 | select | `publicationYearFilter` | Filter publications by year |  |
| 151 | a | `home.html` | KDAI Lab home KDAI Lab |  |
| 155 | a | `contactus.html#contactForm` | Contact KDAI Lab @ |  |
| 156 | a | `https://github.com/QKhang17/AAIRLAB` | KDAI Lab on GitHub GH |  |
| 159 | a | `home.html#features` | Features |  |
| 159 | a | `home.html#workflow` | How it works |  |
| 159 | a | `signIn.html` | Workspace |  |
| 160 | a | `home.html#about` | About KDAI |  |
| 160 | a | `team.html` | Team & Research |  |
| 160 | a | `researchpaper.html` | Research papers |  |
| 160 | a | `contactus.html` | Contact us |  |
| 163 | a | `contactus.html#contactForm` | Send an inquiry |  |
| 167 | a | `privacy.html` | Privacy policy |  |
| 167 | a | `service.html` | Terms of service |  |

### `frontend/mpa/main/HTML/Home/researchtasks.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 29 | a | `#main-content` | Skip to content |  |
| 34 | a | `home.html` | KDAI Lab home |  |
| 39 | button | `button` | Platform |  |
| 43 | a | `home.html#features` | Document Intelligence Explore KDAI's evidence-first document tooling. |  |
| 47 | a | `signIn.html` | Annotation workspace Open the shared annotation workspace. |  |
| 51 | a | `home.html#workflow` | Review & consensus See how experts and models resolve differences. |  |
| 58 | button | `button` | Research |  |
| 62 | a | `team.html` | Team Meet the people behind KDAI's applied research. |  |
| 66 | a | `researchpaper.html` | Publications Read papers, methods, and empirical findings. |  |
| 70 | a | `researchtasks.html` | Research studies View the lab's research studies. |  |
| 74 | a | `home.html#about` | Benchmarks VN-CorpBench, FinIE-LLM, and more. |  |
| 80 | a | `home.html#workflow` | How it works |  |
| 81 | a | `home.html#about` | About |  |
| 84 | a | `signIn.html` | Open workspace |  |
| 85 | button | `homeMenuToggle` | Open navigation |  |
| 105 | a | `team.html` | Meet the research team ↗ |  |
| 106 | a | `home.html` | Back to home ↗ |  |
| 117 | a | `home.html` | KDAI Lab home KDAI Lab |  |
| 121 | a | `contactus.html#contactForm` | Contact KDAI Lab @ |  |
| 122 | a | `https://github.com/QKhang17/AAIRLAB` | KDAI Lab on GitHub GH |  |
| 125 | a | `home.html#features` | Features |  |
| 125 | a | `home.html#workflow` | How it works |  |
| 125 | a | `signIn.html` | Workspace |  |
| 126 | a | `home.html#about` | About KDAI |  |
| 126 | a | `team.html` | Team & Research |  |
| 126 | a | `researchtasks.html` | Research studies |  |
| 126 | a | `researchpaper.html` | Research papers |  |
| 126 | a | `contactus.html` | Contact us |  |
| 129 | a | `contactus.html#contactForm` | Send an inquiry |  |
| 133 | a | `privacy.html` | Privacy policy |  |
| 133 | a | `service.html` | Terms of service |  |

### `frontend/mpa/main/HTML/Home/service.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 32 | a | `home.html` | KDAI Lab home |  |
| 36 | a | `signIn.html` | Open workspace |  |
| 71 | a | `#section-01` | 01. Acceptance of Terms §01 |  |
| 76 | a | `#section-02` | 02. Use of the Service §02 |  |
| 81 | a | `#section-03` | 03. Accounts & Authentication §03 |  |
| 86 | a | `#section-04` | 04. Research and Content §04 |  |
| 91 | a | `#section-05` | 05. User Responsibilities §05 |  |
| 96 | a | `#section-06` | 06. Intellectual Property & Licenses §06 |  |
| 101 | a | `#section-07` | 07. Privacy & Data Handling §07 |  |
| 106 | a | `#section-08` | 08. Availability & Performance §08 |  |
| 111 | a | `#section-09` | 09. Changes to These Terms §09 |  |
| 116 | a | `#section-10` | 10. Contact & Inquiries §10 |  |
| 123 | button | `button` | print Print Terms Document | yes |
| 129 | a | `privacy.html` | verified_user Privacy Policy Charter |  |
| 394 | a | `privacy.html` | Read Privacy Policy arrow_forward |  |
| 476 | a | `contactus.html#contactForm` | Send an inquiry |  |
| 481 | a | `contactus.html` | Contact KDAI mail |  |
| 535 | a | `contactus.html` | Contact KDAI Lab alternate_email |  |
| 537 | a | `home.html` | KDAI Lab home language |  |
| 545 | a | `../Home/researchpaper.html` | Research Papers |  |
| 547 | a | `../Home/team.html` | Team & Research |  |
| 549 | a | `../Home/privacy.html` | Privacy Policy |  |
| 551 | a | `../Home/service.html` | Terms of Service |  |
| 553 | a | `../Home/contactus.html` | Contact Us |  |

### `frontend/mpa/main/HTML/Home/signIn.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 22 | a | `home.html` | KDAI Lab home KDAI Lab |  |
| 29 | form | `loginForm` |  |  |
| 32 | input | `username` | Enter your username |  |
| 37 | input | `password` | Enter your password |  |
| 38 | button | `passwordToggle` | Show password Show | yes |
| 42 | button | `submit` | Sign in → |  |
| 46 | a | `home.html` | ← Back to home |  |

### `frontend/mpa/main/HTML/Home/team.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 26 | a | `#main-content` | Skip to content |  |
| 29 | a | `home.html` | KDAI Lab home |  |
| 34 | button | `button` | Platform |  |
| 38 | a | `home.html#features` | Document Intelligence Explore KDAI's evidence-first document tooling. |  |
| 42 | a | `signIn.html` | Annotation workspace Open the shared annotation workspace. |  |
| 46 | a | `home.html#workflow` | Review & consensus See how experts and models resolve differences. |  |
| 53 | button | `button` | Research |  |
| 57 | a | `team.html` | Team Meet the people behind KDAI's applied research. |  |
| 61 | a | `researchpaper.html` | Publications Read papers, methods, and empirical findings. |  |
| 65 | a | `researchtasks.html` | Research studies View the lab's research studies. |  |
| 69 | a | `home.html#about` | Benchmarks VN-CorpBench, FinIE-LLM, and more. |  |
| 75 | a | `home.html#workflow` | How it works |  |
| 76 | a | `home.html#about` | About |  |
| 79 | a | `signIn.html` | Open workspace |  |
| 80 | button | `homeMenuToggle` | Open navigation |  |
| 179 | a | `https://www.linkedin.com/in/nh%C6%B0-nguy%E1%BB%85n-b8967941a` | Professional profile |  |
| 308 | a | `home.html` | KDAI Lab home KDAI Lab |  |
| 312 | a | `contactus.html#contactForm` | Contact KDAI Lab @ |  |
| 313 | a | `https://github.com/QKhang17/AAIRLAB` | KDAI Lab on GitHub GH |  |
| 316 | a | `home.html#features` | Features |  |
| 316 | a | `home.html#workflow` | How it works |  |
| 316 | a | `signIn.html` | Workspace |  |
| 317 | a | `home.html#about` | About KDAI |  |
| 317 | a | `team.html` | Team & Research |  |
| 317 | a | `researchpaper.html` | Research papers |  |
| 317 | a | `contactus.html` | Contact us |  |
| 320 | a | `contactus.html#contactForm` | Send an inquiry |  |
| 324 | a | `privacy.html` | Privacy policy |  |
| 324 | a | `service.html` | Terms of service |  |

### `frontend/mpa/main/HTML/Manager/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 31 | a | `../../HTML/Manager/Dashboard.html` | dashboard Dashboard |  |
| 32 | a | `../../HTML/Manager/UserManagement.html` | group Users |  |
| 33 | a | `../../HTML/Manager/DocumentManagement.html` | description Documents |  |
| 34 | a | `../../HTML/Manager/Session.html` | smart_toy Sessions |  |
| 35 | a | `../../HTML/Manager/Statistics.html` | monitoring Statistics |  |
| 39 | select | `managerTimeFilter` | Time range |  |
| 39 | button | `managerRefresh` | refresh Refresh |  |
| 47 | a | `../../HTML/Manager/Session.html` | View Detailed Logs |  |

### `frontend/mpa/main/HTML/Manager/DocumentManagement.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 59 | a | `../../HTML/Manager/Dashboard.html` | dashboard Dashboard |  |
| 76 | a | `../../HTML/Manager/UserManagement.html` | group User |  |
| 93 | a | `../../HTML/Manager/DocumentManagement.html` | description Document |  |
| 109 | a | `../../HTML/Manager/Session.html` | smart_toy Session |  |
| 126 | a | `../../HTML/Manager/Statistics.html` | monitoring Statistics |  |
| 177 | input | `text` | Search documents… |  |
| 184 | select | `` |  |  |
| 196 | input | `documentInput` |  |  |
| 198 | button | `uploadDocumentsButton` | upload_file Upload Document | yes |
| 212 | button | `saveDocumentsButton` | save Save |  |
| 281 | button | `button` | chevron_left |  |
| 297 | button | `button` | 1 |  |
| 308 | button | `button` | 2 |  |
| 319 | button | `button` | 3 |  |
| 330 | button | `button` | 4 |  |
| 341 | button | `button` | 5 |  |
| 352 | button | `button` | 6 |  |
| 363 | button | `button` | chevron_right |  |

### `frontend/mpa/main/HTML/Manager/Session.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 117 | a | `../../HTML/Manager/Dashboard.html` | dashboard Dashboard |  |
| 134 | a | `../../HTML/Manager/UserManagement.html` | group User |  |
| 151 | a | `../../HTML/Manager/DocumentManagement.html` | description Document |  |
| 168 | a | `../../HTML/Manager/Session.html` | smart_toy Session |  |
| 184 | a | `../../HTML/Manager/Statistics.html` | monitoring Statistics |  |
| 235 | input | `sessionSearch` | Search sessions… |  |
| 247 | select | `` |  |  |
| 255 | button | `button` | add New Session | yes |
| 329 | button | `button` | add Create First Session |  |
| 348 | button | `button` | chevron_left |  |
| 364 | button | `button` | 1 |  |
| 375 | button | `button` | 2 |  |
| 386 | button | `button` | 3 |  |
| 397 | button | `button` | 4 |  |
| 408 | button | `button` | 5 |  |
| 419 | button | `button` | 6 |  |
| 430 | button | `button` | chevron_right |  |
| 473 | button | `button` | Close session dialog close | yes |
| 503 | input | `sessionName` | e.g. Economic Report Annotation Session |  |
| 520 | textarea | `` | Briefly describe the purpose of this session... |  |
| 566 | input | `text` | Search documents... |  |
| 574 | button | `button` | Select All |  |
| 627 | input | `sessionModelSearch` | Search AI models... |  |
| 635 | button | `button` | Select All |  |
| 688 | input | `text` | Search users... |  |
| 696 | button | `button` | Select All |  |
| 737 | input | `sessionStartDate` |  |  |
| 762 | input | `sessionDueDate` |  |  |
| 786 | button | `button` | Cancel | yes |
| 795 | button | `sessionModalSave` | Create Session |  |

### `frontend/mpa/main/HTML/Manager/Statistics.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 24 | a | `../../HTML/Manager/Dashboard.html` | Dashboard |  |
| 24 | a | `../../HTML/Manager/UserManagement.html` | Users |  |
| 24 | a | `../../HTML/Manager/DocumentManagement.html` | Documents |  |
| 24 | a | `../../HTML/Manager/Session.html` | Sessions |  |
| 24 | a | `../../HTML/Manager/Statistics.html` | Statistics |  |

### `frontend/mpa/main/HTML/Manager/UserManagement.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 52 | input | `text` | Search.. |  |
| 65 | select | `` |  |  |
| 78 | select | `` |  |  |
| 86 | button | `button` | add New User | yes |
| 160 | button | `button` | chevron_left |  |
| 176 | button | `button` | 1 |  |
| 187 | button | `button` | 2 |  |
| 198 | button | `button` | 3 |  |
| 209 | button | `button` | 4 |  |
| 220 | button | `button` | 5 |  |
| 231 | button | `button` | 6 |  |
| 242 | button | `button` | chevron_right |  |
| 277 | button | `button` | Close user dialog close | yes |
| 290 | input | `text` | e.g. John |  |
| 297 | input | `text` | e.g. Doe |  |
| 307 | input | `email` | john.doe@aair.lab |  |
| 317 | select | `` |  |  |
| 330 | select | `` |  |  |
| 348 | button | `button` | Password regeneration is not available yet refresh Regenerate |  |
| 354 | input | `text` | KDAI-992-KXL-551 |  |
| 357 | button | `button` | Copy is not available yet content_copy |  |
| 363 | input | `resetCheck` |  |  |
| 373 | button | `button` | Cancel | yes |
| 378 | button | `submit` | Create |  |

### `frontend/mpa/main/HTML/User/AILabeling/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 53 | button | `refreshDashboard` | refresh Refresh |  |
| 79 | a | `ViewAll.html` | View all tasks → |  |
| 86 | dialog | `manualSessionDialog` |  |  |
| 87 | button | `button` | Close × |  |

### `frontend/mpa/main/HTML/User/AILabeling/Prompt.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 108 | a | `../../User/AILabeling/Dashboard.html` | dashboard Dashboard |  |
| 119 | a | `../../User/AILabeling/ViewAll.html` | list_alt My Tasks |  |
| 130 | a | `../../User/AILabeling/Task.html` | play_circle Session |  |
| 141 | a | `../../User/AILabeling/Prompt.html` | description Prompt |  |
| 192 | input | `text` | Search ... |  |
| 209 | select | `` |  |  |
| 217 | button | `promptNewButton` | add New Prompt | yes |
| 385 | button | `button` | chevron_left |  |
| 401 | button | `button` | 1 |  |
| 412 | button | `button` | 2 |  |
| 423 | button | `button` | 3 |  |
| 434 | button | `button` | 4 |  |
| 445 | button | `button` | 5 |  |
| 456 | button | `button` | 6 |  |
| 467 | button | `button` | chevron_right |  |
| 511 | button | `button` | Close prompt dialog close | yes |
| 536 | input | `text` | e.g. Financial Document Extraction |  |
| 550 | textarea | `` | Describe what this prompt is used for... |  |
| 567 | select | `` |  |  |
| 588 | select | `` |  |  |
| 629 | textarea | `` | Enter your AI prompt... |  |
| 644 | button | `button` | Cancel | yes |
| 653 | button | `submit` | Create Prompt |  |

### `frontend/mpa/main/HTML/User/AILabeling/Task.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 59 | a | `../../User/AILabeling/Dashboard.html` | dashboard Dashboard |  |
| 70 | a | `../../User/AILabeling/ViewAll.html` | list_alt My Tasks |  |
| 81 | a | `../../User/AILabeling/Task.html` | play_circle Session |  |
| 91 | a | `../../User/AILabeling/Prompt.html` | description Prompt |  |
| 147 | select | `` |  |  |
| 159 | button | `runAiButton` | Run AI |  |
| 165 | button | `taskSaveButton` | Save Save |  |
| 171 | button | `button` | Submit Task |  |
| 193 | input | `selectAll` |  |  |
| 205 | button | `button` |  |  |
| 296 | select | `aiPromptSelect` |  |  |

### `frontend/mpa/main/HTML/User/AILabeling/ViewAll.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 118 | a | `../../User/AILabeling/Dashboard.html` | dashboard Dashboard |  |
| 129 | a | `../../User/AILabeling/ViewAll.html` | list_alt My Tasks |  |
| 137 | a | `../../User/AILabeling/Task.html` | play_circle Session |  |
| 148 | a | `../../User/AILabeling/Prompt.html` | description Prompt |  |
| 200 | input | `taskSearch` | Search tasks… |  |
| 217 | select | `taskSessionFilter` |  |  |
| 317 | button | `button` | chevron_left |  |
| 333 | button | `button` | 1 |  |
| 344 | button | `button` | 2 |  |
| 355 | button | `button` | 3 |  |
| 366 | button | `button` | 4 |  |
| 377 | button | `button` | 5 |  |
| 388 | button | `button` | 6 |  |
| 399 | button | `button` | chevron_right |  |

### `frontend/mpa/main/HTML/User/Basic/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 24 | a | `Dashboard.html` | Dashboard |  |
| 25 | button | `basicLogout` | Log out Log out |  |

### `frontend/mpa/main/HTML/User/ManualLabeling/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 52 | button | `continueLastSession` | play_arrow Continue Last Session |  |
| 63 | button | `refreshDashboard` | refresh Refresh |  |
| 89 | a | `ViewAll.html` | View all tasks → |  |
| 96 | dialog | `manualSessionDialog` |  |  |
| 97 | button | `button` | Close × |  |

### `frontend/mpa/main/HTML/User/ManualLabeling/navbar.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 2 | a | `Dashboard.html` | KDAI Lab - Dashboard KDAI |  |
| 7 | a | `Dashboard.html` | dashboard Dashboard |  |
| 8 | a | `ViewAll.html` | list_alt My Tasks |  |
| 9 | a | `Task.html` | edit_note Session |  |
| 14 | button | `button` | Log out of the system Log out |  |

### `frontend/mpa/main/HTML/User/ManualLabeling/Task.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 66 | select | `manualAiModel` |  |  |
| 70 | button | `taskSaveButton` | Save Save |  |
| 71 | button | `button` | Submit Task Submit Task |  |
| 84 | button | `button` |  |  |
| 109 | button | `button` | Fit width width_normal |  |
| 110 | button | `button` | Fit page fit_screen |  |
| 111 | button | `button` | Rotate page rotate_right |  |
| 112 | button | `button` | Search in document search |  |

### `frontend/mpa/main/HTML/User/ManualLabeling/ViewAll.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 141 | input | `taskSearch` | Search tasks… |  |
| 142 | select | `taskSessionFilter` |  |  |
| 143 | select | `taskStatusFilter` |  |  |
| 144 | select | `taskSortSelect` |  |  |
| 221 | button | `button` | chevron_left |  |
| 237 | button | `button` | 1 |  |
| 248 | button | `button` | 2 |  |
| 259 | button | `button` | 3 |  |
| 270 | button | `button` | 4 |  |
| 281 | button | `button` | 5 |  |
| 292 | button | `button` | 6 |  |
| 303 | button | `button` | chevron_right |  |

### `frontend/mpa/main/HTML/User/ManualReview/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 35 | a | `Dashboard.html` | KDAI Lab - Dashboard KDAI |  |
| 40 | a | `Dashboard.html` | dashboard Dashboard |  |
| 41 | a | `ViewAll.html` | list_alt Review Queue |  |
| 46 | button | `button` | Log out of the system Log out |  |
| 53 | button | `button` | Review metrics cover all time. All Time |  |
| 54 | button | `reviewDashboardRefresh` | Refresh |  |

### `frontend/mpa/main/HTML/User/ManualReview/Task.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 44 | a | `Dashboard.html` | KDAI Lab - Dashboard KDAI |  |
| 45 | a | `Dashboard.html` | dashboard Dashboard |  |
| 45 | a | `ViewAll.html` | list_alt Review Queue |  |
| 46 | button | `logoutButton` | Log out Log out |  |
| 48 | button | `saveReviewButton` | save Save Review |  |
| 48 | button | `approveButton` | Resolve all fields to approve task_alt Approve Review |  |
| 49 | button | `sidebarToggle` | Collapse task documents chevron_left |  |
| 51 | button | `button` | Previous page chevron_left |  |
| 51 | button | `button` | Next page chevron_right |  |
| 51 | button | `button` | Zoom in add |  |
| 51 | button | `button` | Zoom out remove |  |
| 52 | input | `differencesOnly` |  |  |

### `frontend/mpa/main/HTML/User/ManualReview/ViewAll.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 51 | a | `Dashboard.html` | KDAI Lab - Dashboard KDAI |  |
| 56 | a | `Dashboard.html` | dashboard Dashboard |  |
| 57 | a | `ViewAll.html` | list_alt Review Queue |  |
| 62 | button | `button` | Log out of the system Log out |  |
| 82 | input | `reviewQueueSearch` | Search tasks… |  |
| 99 | select | `reviewQueueSession` |  |  |
| 107 | select | `reviewQueueStatus` |  |  |
| 242 | button | `button` | chevron_left |  |
| 258 | button | `button` | 1 |  |
| 269 | button | `button` | 2 |  |
| 280 | button | `button` | 3 |  |
| 291 | button | `button` | 4 |  |
| 302 | button | `button` | 5 |  |
| 313 | button | `button` | 6 |  |
| 324 | button | `button` | chevron_right |  |

### `frontend/mpa/main/HTML/User/ResultAnalysis/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 30 | select | `analystRangeSelect` | Time range |  |
| 31 | button | `analystRefresh` | refresh Refresh |  |

### `frontend/mpa/main/HTML/User/ResultAnalysis/navbar.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 2 | a | `Dashboard.html` | KDAI Lab - Dashboard KDAI |  |
| 6 | button | `button` | Open navigation Menu |  |
| 8 | a | `Dashboard.html` | Dashboard |  |
| 9 | a | `ViewAll.html` | Task List |  |
| 10 | a | `Task.html` | Analysis |  |
| 18 | button | `raLogout` | Log out of the system Log out |  |

### `frontend/mpa/main/HTML/User/ResultAnalysis/Task.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 27 | a | `Dashboard.html` | KDAI Lab - Dashboard KDAI |  |
| 33 | a | `Dashboard.html` | Dashboard |  |
| 34 | a | `ViewAll.html` | Task List |  |
| 35 | a | `Task.html` | Analysis |  |
| 44 | button | `raLogout` | Log out Log out |  |
| 59 | select | `raTaskSelect` |  |  |
| 61 | button | `raAnalyze` | compare Analyze |  |
| 65 | button | `raCompleteAnalysis` | task_alt Complete Analysis |  |
| 76 | button | `raToggleDocuments` | Collapse document list chevron_left |  |
| 107 | select | `raModelA` |  |  |
| 120 | select | `raModelB` |  |  |
| 139 | button | `raCloseNote` | Close note close |  |
| 147 | textarea | `raCorrectionPrompt` |  |  |
| 149 | button | `raRunCorrection` | refresh Run correction |  |
| 157 | textarea | `raOriginalPrompt` |  |  |
| 159 | button | `raImprovePrompt` | edit_note Improve original prompt |  |

### `frontend/mpa/main/HTML/User/ResultAnalysis/ViewAll.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 59 | input | `taskSearch` | Search tasks... |  |
| 76 | select | `sessionFilter` |  |  |
| 84 | select | `statusFilter` |  |  |
| 212 | button | `button` | chevron_left |  |
| 228 | button | `button` | 1 |  |
| 239 | button | `button` | 2 |  |
| 250 | button | `button` | 3 |  |
| 261 | button | `button` | 4 |  |
| 272 | button | `button` | 5 |  |
| 283 | button | `button` | 6 |  |
| 294 | button | `button` | chevron_right |  |

### `frontend/mpa/main/HTML/User/Terminology/BaseManagement.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 82 | form | `termForm` |  |  |
| 85 | input | `termName` |  |  |
| 95 | input | `termAbbreviation` | Optional |  |
| 105 | input | `termCategory` |  |  |
| 116 | textarea | `termDefinition` |  |  |
| 128 | input | `` | Add a synonym |  |
| 140 | input | `` | Add a related term |  |
| 151 | textarea | `termExample` |  |  |
| 161 | select | `termStatusEnhanced` |  |  |
| 173 | button | `termCancel` | Cancel |  |
| 181 | button | `` | Save Term |  |
| 202 | select | `historyUser` |  |  |
| 209 | select | `historyTerm` |  |  |

### `frontend/mpa/main/HTML/User/Terminology/Dashboard.html`

| Line | Element | Identifier / target | Text / accessible name | Inline handler |
|---:|---|---|---|---|
| 57 | select | `dashboardRange` | Time range |  |
| 65 | button | `dashboardRefresh` | refresh Refresh |  |
| 164 | button | `viewAllTerms` | View All chevron_right |  |
| 195 | button | `viewTerminologyCategories` | View all categories |  |

## HTTP endpoint mappings

| Method | Path | Handler | Source |
|---|---|---|---|
| POST | `/api/auth/login` | `login` | `backend/src/main/java/vn/edu/aair/auth/AuthController.java:47` |
| GET | `/api/auth/csrf` | `csrf` | `backend/src/main/java/vn/edu/aair/auth/AuthController.java:70` |
| GET | `/api/auth/me` | `currentUser` | `backend/src/main/java/vn/edu/aair/auth/AuthController.java:75` |
| POST | `/api/auth/logout` | `logout` | `backend/src/main/java/vn/edu/aair/auth/AuthController.java:85` |
| POST | `/api/qa/cleanup` | `cleanup` | `backend/src/main/java/vn/edu/aair/qa/QaDataController.java:37` |
| GET | `/api/dashboard` | `dashboard` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:32` |
| GET | `/api/profile` | `profile` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:33` |
| PUT | `/api/profile/password` | `password` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:34` |
| GET | `/api/users` | `users` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:35` |
| GET | `/api/roles` | `roles` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:36` |
| GET | `/api/account-roles` | `accountRoles` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:37` |
| GET | `/api/permissions` | `permissions` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:38` |
| PUT | `/api/permissions/{role}` | `updatePermissions` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:39` |
| GET | `/api/permissions/users/{id}` | `userPermissions` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:40` |
| PUT | `/api/permissions/users/{id}` | `updateUserPermissions` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:41` |
| POST | `/api/users` | `createUser` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:42` |
| PUT | `/api/users/{id}` | `updateUser` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:43` |
| GET | `/api/audit-logs` | `logs` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:44` |
| GET | `/api/assignees` | `assignees` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:45` |
| GET | `/api/documents` | `documents` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:46` |
| GET | `/api/documents/page` | `documentsPage` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:47` |
| POST | `/api/documents` | `upload` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:53` |
| PUT | `/api/documents/{id}` | `updateDocument` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:68` |
| DELETE | `/api/documents/{id}` | `deleteDocument` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:70` |
| GET | `/api/documents/{id}/file` | `file` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:71` |
| GET | `/api/sessions` | `sessions` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:79` |
| GET | `/api/sessions/page` | `sessionsPage` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:80` |
| POST | `/api/sessions` | `session` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:85` |
| DELETE | `/api/sessions/{id}` | `deleteSession` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:86` |
| PUT | `/api/sessions/{id}/members` | `members` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:87` |
| PATCH | `/api/sessions/{id}/status` | `sessionStatus` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:88` |
| GET | `/api/sessions/{id}/manual-ai` | `manualAiJobs` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:89` |
| GET | `/api/sessions/{id}/ai-jobs` | `sessionAiJobs` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:90` |
| POST | `/api/sessions/{id}/ai-jobs/{documentId}/retry` | `retrySessionAi` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:91` |
| POST | `/api/sessions/{id}/manual-ai/{documentId}/retry` | `retryManualAi` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:92` |
| GET | `/api/tasks` | `tasks` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:93` |
| GET | `/api/tasks/{id}` | `task` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:101` |
| GET | `/api/tasks/{id}/ai-results` | `aiResults` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:106` |
| GET | `/api/tasks/{id}/manual-results` | `latestManualResults` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:107` |
| GET | `/api/session-completion` | `sessionCompletion` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:108` |
| POST | `/api/tasks` | `createTask` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:112` |
| PUT | `/api/tasks/{id}/assignment` | `assign` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:113` |
| POST | `/api/tasks/{id}/start` | `start` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:114` |
| POST | `/api/tasks/{id}/run-ai` | `runAi` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:115` |
| GET | `/api/tasks/{taskId}/ai-jobs/{jobId}` | `aiJob` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:116` |
| PUT | `/api/tasks/{id}/labels` | `labels` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:117` |
| PUT | `/api/tasks/{id}/manual-draft` | `manualDraft` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:118` |
| PUT | `/api/tasks/{id}/result-draft` | `resultDraft` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:119` |
| DELETE | `/api/tasks/{id}/result-draft` | `discardResultDraft` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:120` |
| POST | `/api/tasks/{id}/submit` | `submit` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:121` |
| POST | `/api/tasks/{id}/review` | `review` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:122` |
| PATCH | `/api/tasks/{id}/sections/{fieldKey}` | `section` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:123` |
| POST | `/api/work-time/start` | `startWorkTime` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:124` |
| POST | `/api/work-time/{id}/heartbeat` | `heartbeat` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:125` |
| POST | `/api/work-time/{id}/stop` | `stopWorkTime` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:126` |
| GET | `/api/review-cases` | `reviewCases` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:127` |
| GET | `/api/review-cases/{id}` | `reviewCase` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:128` |
| POST | `/api/review-cases` | `createReviewCase` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:129` |
| PUT | `/api/review-cases/{id}/fields/{fieldKey}` | `reviewField` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:130` |
| POST | `/api/review-cases/{id}/complete` | `completeReviewCase` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:131` |
| PUT | `/api/analysis/tasks/{id}/fields/{fieldKey}` | `analysisField` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:132` |
| POST | `/api/analysis/complete` | `completeAnalysis` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:133` |
| GET | `/api/terms` | `terms` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:134` |
| POST | `/api/terms` | `createTerm` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:135` |
| PUT | `/api/terms/{id}` | `updateTerm` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:136` |
| DELETE | `/api/terms/{id}` | `deleteTerm` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:137` |
| GET | `/api/term-audit-logs` | `termAuditLogs` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:138` |
| GET | `/api/prompts` | `prompts` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:139` |
| GET | `/api/prompts/options` | `promptOptions` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:140` |
| GET | `/api/prompts/system-default` | `systemPrompt` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:141` |
| POST | `/api/prompts` | `createPrompt` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:145` |
| PUT | `/api/prompts/{id}` | `updatePrompt` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:146` |
| DELETE | `/api/prompts/{id}` | `deletePrompt` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:147` |
| GET | `/api/statistics` | `statistics` | `backend/src/main/java/vn/edu/aair/workflow/WorkspaceController.java:148` |

## Dynamic UI events and controls

Source sites, not execution proof. Shared handlers can generate multiple runtime controls.

| Source | Event / creation |
|---|---|
| `frontend/mpa/main/JavaScript/adminLogView.js:20` | keydown |
| `frontend/mpa/main/JavaScript/contact.js:78` | input |
| `frontend/mpa/main/JavaScript/contact.js:79` | change |
| `frontend/mpa/main/JavaScript/contact.js:82` | submit |
| `frontend/mpa/main/JavaScript/contact.js:83` | click |
| `frontend/mpa/main/JavaScript/contact.js:86` | click |
| `frontend/mpa/main/JavaScript/greeting.js:29` | DOMContentLoaded |
| `frontend/mpa/main/JavaScript/guidelineModal.js:10` | button |
| `frontend/mpa/main/JavaScript/guidelineModal.js:27` | click |
| `frontend/mpa/main/JavaScript/guidelineModal.js:28` | click |
| `frontend/mpa/main/JavaScript/guidelineModal.js:29` | click |
| `frontend/mpa/main/JavaScript/guidelineModal.js:30` | keydown |
| `frontend/mpa/main/JavaScript/home.js:13` | scroll |
| `frontend/mpa/main/JavaScript/home.js:52` | mouseenter |
| `frontend/mpa/main/JavaScript/home.js:59` | mouseleave |
| `frontend/mpa/main/JavaScript/home.js:63` | focusin |
| `frontend/mpa/main/JavaScript/home.js:70` | focusout |
| `frontend/mpa/main/JavaScript/home.js:76` | click |
| `frontend/mpa/main/JavaScript/home.js:83` | keydown |
| `frontend/mpa/main/JavaScript/home.js:99` | click |
| `frontend/mpa/main/JavaScript/home.js:103` | click |
| `frontend/mpa/main/JavaScript/home.js:107` | click |
| `frontend/mpa/main/JavaScript/home.js:114` | keydown |
| `frontend/mpa/main/JavaScript/home.js:131` | resize |
| `frontend/mpa/main/JavaScript/home.js:175` | scroll |
| `frontend/mpa/main/JavaScript/home.js:176` | resize |
| `frontend/mpa/main/JavaScript/language.js:79` | button |
| `frontend/mpa/main/JavaScript/language.js:88` | click |
| `frontend/mpa/main/JavaScript/language.js:102` | button |
| `frontend/mpa/main/JavaScript/language.js:130` | click |
| `frontend/mpa/main/JavaScript/language.js:135` | keydown |
| `frontend/mpa/main/JavaScript/language.js:138` | click |
| `frontend/mpa/main/JavaScript/language.js:166` | DOMContentLoaded |
| `frontend/mpa/main/JavaScript/manualNavbar.js:22` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:175` | input |
| `frontend/mpa/main/JavaScript/manualReview.js:179` | beforeunload |
| `frontend/mpa/main/JavaScript/manualReview.js:199` | button |
| `frontend/mpa/main/JavaScript/manualReview.js:200` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:291` | button, pointerdown, pointermove, pointerup, pointercancel, keydown, click |
| `frontend/mpa/main/JavaScript/manualReview.js:293` | keydown |
| `frontend/mpa/main/JavaScript/manualReview.js:302` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:307` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:315` | keydown |
| `frontend/mpa/main/JavaScript/manualReview.js:321` | change |
| `frontend/mpa/main/JavaScript/manualReview.js:322` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:323` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:324` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:347` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:348` | click |
| `frontend/mpa/main/JavaScript/manualReview.js:357` | pagehide |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:8` | button |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:25` | click |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:30` | keydown |
| `frontend/mpa/main/JavaScript/mobileNavigation.js:37` | click |
| `frontend/mpa/main/JavaScript/navbar.js:93` | click |
| `frontend/mpa/main/JavaScript/navbar.js:97` | keydown |
| `frontend/mpa/main/JavaScript/navbar.js:104` | click |
| `frontend/mpa/main/JavaScript/navbar.js:112` | click |
| `frontend/mpa/main/JavaScript/PDF_View.js:16` | click |
| `frontend/mpa/main/JavaScript/permissionManagement.js:89` | click |
| `frontend/mpa/main/JavaScript/permissionManagement.js:91` | change |
| `frontend/mpa/main/JavaScript/permissionManagement.js:94` | click, change, change, change, click |
| `frontend/mpa/main/JavaScript/permissionManagement.js:102` | click |
| `frontend/mpa/main/JavaScript/permissionManagement.js:152` | input, input, click, click, change, click, click, click, click, click, click, click |
| `frontend/mpa/main/JavaScript/research.js:93` | change |
| `frontend/mpa/main/JavaScript/resultAnalysisDashboard.js:72` | click |
| `frontend/mpa/main/JavaScript/resultAnalysisDashboard.js:82` | change |
| `frontend/mpa/main/JavaScript/resultAnalysisDashboard.js:83` | click |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:35` | button |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:47` | button |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:60` | input, change, change |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:69` | button |
| `frontend/mpa/main/JavaScript/resultAnalysisViewAll.js:73` | click |
| `frontend/mpa/main/JavaScript/sessionCompletion.js:25` | keydown |
| `frontend/mpa/main/JavaScript/sessionCompletion.js:44` | click |
| `frontend/mpa/main/JavaScript/sessionCompletion.js:45` | click |
| `frontend/mpa/main/JavaScript/sessionHistory.js:176` | click |
| `frontend/mpa/main/JavaScript/sessionHistory.js:189` | click |
| `frontend/mpa/main/JavaScript/signIn.js:12` | submit |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:36` | click |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:37` | click |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:122` | button |
| `frontend/mpa/main/JavaScript/terminologyDashboard.js:127` | click |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:56` | button |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:60` | button, click |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:61` | keydown, blur |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:65` | click, click, click |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:74` | input |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:76` | submit |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:113` | click, click, input, change, change |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:114` | click |
| `frontend/mpa/main/JavaScript/terminologyManagement.js:115` | click, change |
| `frontend/mpa/main/JavaScript/timeTracking.js:60` | visibilitychange |
| `frontend/mpa/main/JavaScript/timeTracking.js:61` | pagehide |
| `frontend/mpa/main/JavaScript/workspace.js:176` | button |
| `frontend/mpa/main/JavaScript/workspace.js:217` | button |
| `frontend/mpa/main/JavaScript/workspace.js:248` | pointerdown |
| `frontend/mpa/main/JavaScript/workspace.js:253` | pointermove |
| `frontend/mpa/main/JavaScript/workspace.js:256` | pointerup |
| `frontend/mpa/main/JavaScript/workspace.js:257` | pointercancel |
| `frontend/mpa/main/JavaScript/workspace.js:258` | keydown |
| `frontend/mpa/main/JavaScript/workspace.js:292` | button |
| `frontend/mpa/main/JavaScript/workspace.js:341` | pointerdown |
| `frontend/mpa/main/JavaScript/workspace.js:347` | pointermove |
| `frontend/mpa/main/JavaScript/workspace.js:350` | pointerup |
| `frontend/mpa/main/JavaScript/workspace.js:354` | pointercancel |
| `frontend/mpa/main/JavaScript/workspace.js:355` | keydown |
| `frontend/mpa/main/JavaScript/workspace.js:362` | click |
| `frontend/mpa/main/JavaScript/workspace.js:497` | click |
| `frontend/mpa/main/JavaScript/workspace.js:521` | click |
| `frontend/mpa/main/JavaScript/workspace.js:538` | input |
| `frontend/mpa/main/JavaScript/workspace.js:543` | change |
| `frontend/mpa/main/JavaScript/workspace.js:588` | change |
| `frontend/mpa/main/JavaScript/workspace.js:700` | change |
| `frontend/mpa/main/JavaScript/workspace.js:728` | beforeunload |
| `frontend/mpa/main/JavaScript/workspace.js:731` | dialog |
| `frontend/mpa/main/JavaScript/workspace.js:734` | button |
| `frontend/mpa/main/JavaScript/workspace.js:735` | click |
| `frontend/mpa/main/JavaScript/workspace.js:756` | button |
| `frontend/mpa/main/JavaScript/workspace.js:766` | button, click |
| `frontend/mpa/main/JavaScript/workspace.js:769` | close |
| `frontend/mpa/main/JavaScript/workspace.js:802` | input |
| `frontend/mpa/main/JavaScript/workspace.js:898` | input |
| `frontend/mpa/main/JavaScript/workspace.js:899` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1046` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1051` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1056` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1062` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1066` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1103` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1108` | input |
| `frontend/mpa/main/JavaScript/workspace.js:1111` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1118` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1404` | input |
| `frontend/mpa/main/JavaScript/workspace.js:1405` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1406` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1462` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1463` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1464` | input, change, change, change |
| `frontend/mpa/main/JavaScript/workspace.js:1465` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1497` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1554` | load |
| `frontend/mpa/main/JavaScript/workspace.js:1586` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1594` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1632` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1633` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1635` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1667` | aair:pdf-pagechange |
| `frontend/mpa/main/JavaScript/workspace.js:1696` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1698` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1716` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1718` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1719` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1720` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1721` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1722` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1723` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1724` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1725` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1726` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1731` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1732` | pagehide |
| `frontend/mpa/main/JavaScript/workspace.js:1734` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1794` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1819` | input |
| `frontend/mpa/main/JavaScript/workspace.js:1820` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1846` | dialog |
| `frontend/mpa/main/JavaScript/workspace.js:1852` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1856` | input |
| `frontend/mpa/main/JavaScript/workspace.js:1858` | textarea |
| `frontend/mpa/main/JavaScript/workspace.js:1863` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1865` | select |
| `frontend/mpa/main/JavaScript/workspace.js:1867` | input |
| `frontend/mpa/main/JavaScript/workspace.js:1876` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1877` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1878` | button |
| `frontend/mpa/main/JavaScript/workspace.js:1922` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1926` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1937` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1938` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1939` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1940` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1941` | change |
| `frontend/mpa/main/JavaScript/workspace.js:1948` | click, click |
| `frontend/mpa/main/JavaScript/workspace.js:1949` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1950` | click |
| `frontend/mpa/main/JavaScript/workspace.js:1976` | input |
| `frontend/mpa/main/JavaScript/workspace.js:1977` | keydown |
| `frontend/mpa/main/JavaScript/workspace.js:1998` | close |
| `frontend/mpa/main/JavaScript/workspace.js:2022` | input |
| `frontend/mpa/main/JavaScript/workspace.js:2024` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2025` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2027` | textarea |
| `frontend/mpa/main/JavaScript/workspace.js:2029` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2033` | input |
| `frontend/mpa/main/JavaScript/workspace.js:2034` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2035` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2078` | click, click |
| `frontend/mpa/main/JavaScript/workspace.js:2079` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2081` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2094` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2095` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2097` | click, click, change, keydown |
| `frontend/mpa/main/JavaScript/workspace.js:2098` | input, input |
| `frontend/mpa/main/JavaScript/workspace.js:2099` | keydown |
| `frontend/mpa/main/JavaScript/workspace.js:2149` | visibilitychange |
| `frontend/mpa/main/JavaScript/workspace.js:2150` | pagehide |
| `frontend/mpa/main/JavaScript/workspace.js:2177` | change |
| `frontend/mpa/main/JavaScript/workspace.js:2191` | change |
| `frontend/mpa/main/JavaScript/workspace.js:2379` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2383` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2418` | pagehide |
| `frontend/mpa/main/JavaScript/workspace.js:2432` | change |
| `frontend/mpa/main/JavaScript/workspace.js:2479` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2481` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2513` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2566` | input, change |
| `frontend/mpa/main/JavaScript/workspace.js:2606` | button |
| `frontend/mpa/main/JavaScript/workspace.js:2629` | click |
| `frontend/mpa/main/JavaScript/workspace.js:2672` | input |
| `frontend/mpa/main/JavaScript/workspace.js:2677` | change |
| `frontend/mpa/main/JavaScript/workspace.js:2757` | select |
| `frontend/mpa/main/JavaScript/workspace.js:2760` | change |
| `frontend/mpa/main/JavaScript/workspace.js:2929` | click, keydown |
| `frontend/mpa/main/JavaScript/workspace.js:2934` | change |
| `frontend/mpa/main/JavaScript/workspace.js:3004` | change |
| `frontend/mpa/main/JavaScript/workspace.js:3046` | change |
| `frontend/mpa/main/JavaScript/workspace.js:3047` | change |
| `frontend/mpa/main/JavaScript/workspace.js:3050` | submit |
| `frontend/mpa/main/JavaScript/workspace.js:3106` | button |
| `frontend/mpa/main/JavaScript/workspace.js:3141` | button, click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:158` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:188` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:193` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:199` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:200` | click, click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:201` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:202` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:207` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:212` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:213` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:233` | click, click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:234` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:235` | input |
| `frontend/mpa/main/JavaScript/workspaceShell.js:244` | keydown |
| `frontend/mpa/main/JavaScript/workspaceShell.js:268` | resize |
| `frontend/mpa/main/JavaScript/workspaceShell.js:334` | click |
| `frontend/mpa/main/JavaScript/workspaceShell.js:344` | change |
| `frontend/mpa/main/JavaScript/workspaceShell.js:356` | click |
| `frontend/mpa/main/JavaScript/workspaceViews.js:15` | button |
| `frontend/mpa/main/JavaScript/workspaceViews.js:22` | click |

## Backend services, jobs and schema

- `backend/src/main/java/vn/edu/aair/accounts/AccountMailService.java:16` — public class AccountMailService {
- `backend/src/main/java/vn/edu/aair/auth/AuthService.java:13` — public class AuthService {
- `backend/src/main/java/vn/edu/aair/auth/JwtAuthenticationFilter.java:21` — public class JwtAuthenticationFilter extends OncePerRequestFilter {
- `backend/src/main/java/vn/edu/aair/auth/JwtRevocationService.java:16` — public class JwtRevocationService {
- `backend/src/main/java/vn/edu/aair/auth/JwtRevocationService.java:41` — @Scheduled(fixedDelayString = "${app.auth.revocation-cleanup-delay-ms:3600000}")
- `backend/src/main/java/vn/edu/aair/auth/JwtService.java:20` — public class JwtService {
- `backend/src/main/java/vn/edu/aair/auth/LoginRateLimiter.java:16` — public class LoginRateLimiter {
- `backend/src/main/java/vn/edu/aair/config/AiJobConfig.java:11` — @EnableScheduling
- `backend/src/main/java/vn/edu/aair/config/AiJobConfig.java:12` — public class AiJobConfig {
- `backend/src/main/java/vn/edu/aair/config/LocalSchemaCompatibilityInitializer.java:20` — @Profile("default")
- `backend/src/main/java/vn/edu/aair/config/LocalSchemaCompatibilityInitializer.java:21` — public class LocalSchemaCompatibilityInitializer {
- `backend/src/main/java/vn/edu/aair/config/LocalTestAccountInitializer.java:24` — @Profile("local-seed & !qa & !prod")
- `backend/src/main/java/vn/edu/aair/config/LocalTestAccountInitializer.java:25` — public class LocalTestAccountInitializer implements ApplicationRunner {
- `backend/src/main/java/vn/edu/aair/config/ObjectStorageConfig.java:19` — public class ObjectStorageConfig {
- `backend/src/main/java/vn/edu/aair/config/ProductionConfigurationValidator.java:16` — @Profile("prod")
- `backend/src/main/java/vn/edu/aair/config/SecurityConfig.java:37` — public class SecurityConfig {
- `backend/src/main/java/vn/edu/aair/extraction/AiRateLimiter.java:16` — public class AiRateLimiter {
- `backend/src/main/java/vn/edu/aair/history/ManualResultHistoryExporter.java:16` — public class ManualResultHistoryExporter {
- `backend/src/main/java/vn/edu/aair/history/ManualResultHistoryExporter.java:28` — @Scheduled(fixedDelayString="${app.manual-result-history.delay-ms:5000}")
- `backend/src/main/java/vn/edu/aair/qa/QaDataController.java:24` — @Profile("qa")
- `backend/src/main/java/vn/edu/aair/workflow/AiExtractionService.java:44` — public class AiExtractionService {
- `backend/src/main/java/vn/edu/aair/workflow/AiExtractionService.java:225` — @Scheduled(fixedDelayString="${app.ai.jobs.poll-delay-ms:500}")
- `backend/src/main/java/vn/edu/aair/workflow/WorkspaceService.java:31` — public class WorkspaceService {
- `database/admin/grant_aair_app_privileges.sql`
- `database/admin/keep_only_admin_manager.sql`
- `database/bootstrap/aair_full_schema_pgadmin.sql`
- `database/bootstrap/create_database.sql`
- `database/patches/add_ai_extraction_jobs.sql`
- `database/patches/add_annotation_evidence.sql`
- `database/patches/add_annotation_source_page.sql`
- `database/patches/add_document_object_storage.sql`
- `database/patches/add_manual_label_review_state.sql`
- `database/patches/add_manual_session_ai.sql`
- `database/patches/add_missing_feature_tables.sql`
- `database/patches/add_pdf_data_and_session_due.sql`
- `database/patches/add_prompt_model_defaults.sql`
- `database/patches/add_result_analysis_completion.sql`
- `database/patches/add_result_analyst_assignment.sql`
- `database/patches/add_review_final_source_page.sql`
- `database/patches/add_shared_auth_state.sql`
- `database/patches/add_terminology_role.sql`
- `database/patches/add_user_email.sql`
- `database/patches/add_user_permissions_and_terminology_audit.sql`
- `database/patches/add_user_workload_status.sql`
- `database/patches/allow_user_role_for_session_assignment.sql`
- `database/patches/apply_all_latest_patches.sql`
- `database/patches/legacy/create_ai_labeler_results.sql`
- `database/patches/legacy/create_feature_schema.sql`
- `database/patches/legacy/create_manual_labeler_results.sql`
- `database/patches/legacy/create_role_accounts.sql`
- `database/patches/legacy/create_role_permissions.sql`
- `database/patches/legacy/create_terminology_entries.sql`
- `database/patches/legacy/create_users_table.sql`

Inventory totals: 37 HTML files, 532 static controls, 74 mapped HTTP methods, 251 dynamic event/control source lines.
