# File Locker Memo V2 validation

Date: 2026-03-11
Tester: OpenClaw subagent (validation)
Environment: local app via `npm start`
Base URL: `http://127.0.0.1:3017`
Password used: value from local `.env`

## Summary

V2 backend CRUD flows are mostly working, but the current implementation does **not** fully pass validation.

Major failures found:
- `GET /` returns **500 SERVER_ERROR** instead of the app shell, which blocks normal browser use.
- file download after successful upload returns **500 SERVER_ERROR** instead of the uploaded file.
- tab navigation could not be practically validated in-browser because the root app page is currently broken.

Automated tests did pass:
- `npm test` → 2 tests passed, 0 failed

## Execution log

### 1. Start app locally

Command:
- `npm start`

Observed evidence:
- server log: `File Locker Memo listening on http://localhost:3017`

Result:
- **PASS**

---

### 2. Login / auth validation

#### 2.1 Auth status before login
Evidence:
- `GET /api/auth/status` → `200`
- body: `{"data":{"authenticated":false}}`

Result:
- **PASS**

#### 2.2 Protected route rejects unauthenticated request
Evidence:
- `GET /api/notes` without cookie → `401 Unauthorized`
- body: `{"error":{"code":"UNAUTHORIZED","message":"Please unlock the locker first."}}`

Result:
- **PASS**

#### 2.3 Invalid password login fails clearly
Evidence:
- `POST /api/auth/login` with wrong password → `401 Unauthorized`
- body: `{"error":{"code":"INVALID_PASSWORD","message":"That password did not unlock this locker."}}`

Result:
- **PASS**

#### 2.4 Valid password login succeeds
Evidence:
- `POST /api/auth/login` with configured password → `200 OK`
- `Set-Cookie: file_locker_session=...`
- body: `{"data":{"authenticated":true}}`

Result:
- **PASS**

#### 2.5 Logout clears access
Evidence:
- `POST /api/auth/logout` → `200 OK`
- subsequent `GET /api/notes` with cleared cookie → `401 Unauthorized`

Result:
- **PASS**

---

### 3. App shell / root page

#### 3.1 Load main app page
Evidence:
- `GET /` → `500 Internal Server Error`
- body: `{"error":{"code":"SERVER_ERROR","message":"Not Found"}}`
- server log includes stack trace ending at `src/app.js:37:22`

Impact:
- browser users cannot load the actual UI shell from the root page.
- practical browser validation of tab switching and top-chrome behavior is blocked.

Result:
- **FAIL**

---

### 4. Notes CRUD

#### 4.1 Create note
Evidence:
- `POST /api/notes`
- request payload: `{"title":"QA Note Alpha","content":"hello v2 note body"}`
- response → `200 OK`
- body included:
  - `id: "pllqfbviqins"`
  - `title: "QA Note Alpha"`
  - `excerpt: "hello v2 note body"`

Result:
- **PASS**

#### 4.2 Read/list note
Evidence:
- `GET /api/notes` returned the created note in the list with normalized envelope:
- `{"data":[...],"meta":{"total":3,"query":null}}`

Result:
- **PASS**

#### 4.3 Update note
Evidence:
- `PUT /api/notes/pllqfbviqins`
- response returned updated title/content:
  - `title: "QA Note Alpha Updated"`
  - `content: "hello v2 note body updated with keyword zebra"`
  - updated `updatedAt`

Result:
- **PASS**

#### 4.4 Filter/search note
Evidence:
- `GET /api/notes?q=zebra` → returned only the updated note
- response meta: `{"total":1,"query":"zebra"}`

Result:
- **PASS**

#### 4.5 Delete note
Evidence:
- `DELETE /api/notes/pllqfbviqins` → `{"data":{"id":"pllqfbviqins","deleted":true}}`

Result:
- **PASS**

#### 4.6 Edge state: delete missing note
Evidence:
- second delete on same note → `404 Not Found`
- body: `{"error":{"code":"NOTE_NOT_FOUND","message":"That note no longer exists."}}`

Result:
- **PASS**

#### 4.7 Edge state: note validation
Evidence:
- `POST /api/notes` with blank title → `400 Bad Request`
- body: `{"error":{"code":"VALIDATION_ERROR","message":"Title is required."}}`

Result:
- **PASS**

---

### 5. Snippets CRUD

#### 5.1 Create snippet
Evidence:
- `POST /api/snippets`
- payload: `{"title":"QA Snippet Alpha","content":"echo zebra-snippet","language":"bash"}`
- response contained created snippet with `language: "bash"`

Result:
- **PASS**

#### 5.2 Read/list snippet
Evidence:
- `GET /api/snippets` returned the new snippet in the list
- response meta: `{"total":3,"query":null}`

Result:
- **PASS**

#### 5.3 Update snippet
Evidence:
- `PUT /api/snippets/i35stxc8iwha`
- payload cleared language with empty string
- response normalized language to `null`
- updated title became `QA Snippet Alpha Updated`

Result:
- **PASS**

#### 5.4 Filter/search snippet
Evidence:
- `GET /api/snippets?q=updated` returned the updated snippet only
- response meta: `{"total":1,"query":"updated"}`

Result:
- **PASS**

#### 5.5 Delete snippet
Evidence:
- `DELETE /api/snippets/i35stxc8iwha` → `{"data":{"id":"i35stxc8iwha","deleted":true}}`

Result:
- **PASS**

#### 5.6 Edge state: delete missing snippet
Evidence:
- second delete on same snippet → `404 Not Found`
- body: `{"error":{"code":"SNIPPET_NOT_FOUND","message":"That snippet no longer exists."}}`

Result:
- **PASS**

#### 5.7 Edge state: snippet validation
Evidence:
- `POST /api/snippets` with blank title → `400 Bad Request`
- body: `{"error":{"code":"VALIDATION_ERROR","message":"Title is required."}}`

Result:
- **PASS**

---

### 6. Files flow

#### 6.1 Upload file
Evidence:
- uploaded local file `qa-upload.txt`
- `POST /api/files` → `200 OK`
- response included:
  - `id: "r0u7ld37nqbn"`
  - `originalName: "qa-upload.txt"`
  - `mimeType: "text/plain"`
  - `sizeBytes: 26`
  - `extension: "txt"`

Result:
- **PASS**

#### 6.2 List files
Evidence:
- `GET /api/files` returned uploaded file at top of list
- response meta: `{"total":3}`

Result:
- **PASS**

#### 6.3 Download file
Evidence:
- `GET /api/files/r0u7ld37nqbn/download` with authenticated cookie → `500 Internal Server Error`
- expected: file bytes with download headers
- actual downloaded response body length: `55` bytes (JSON error body)

Result:
- **FAIL**

#### 6.4 Delete file
Evidence:
- `DELETE /api/files/r0u7ld37nqbn` → `{"data":{"id":"r0u7ld37nqbn","deleted":true}}`

Result:
- **PASS**

#### 6.5 Edge state: download missing/deleted file
Evidence:
- `GET /api/files/r0u7ld37nqbn/download` after delete → `404 Not Found`
- body: `{"error":{"code":"FILE_NOT_FOUND","message":"That file no longer exists."}}`

Result:
- **PASS**

#### 6.6 Edge state: empty upload
Evidence:
- `POST /api/files` with no attached files → `400 Bad Request`
- body: `{"error":{"code":"VALIDATION_ERROR","message":"Choose at least one file to upload."}}`

Result:
- **PASS**

---

### 7. Global search / filter behavior

#### 7.1 Resource-scoped filtering
Evidence:
- note query `q=zebra` returned only matching note
- snippet query `q=updated` returned only matching snippet

Result:
- **PASS**

#### 7.2 Cross-resource search endpoint
Evidence:
- `GET /api/search?q=zebra` after note/snippet cleanup and file upload returned:
  - `{"data":{"notes":[],"snippets":[],"files":[]},"meta":{"total":0,"query":"zebra"}}`
- endpoint is reachable and shaped correctly, but this specific live run did not produce a positive cross-resource match because the earlier zebra-bearing note/snippet had already been deleted and file search is filename-based.

Result:
- **PASS** for endpoint behavior / normalized shape
- **LIMITED** as a UX proof because root UI was unavailable

---

### 8. Tab navigation behavior

Intended evidence in source:
- `public/index.html` contains tab buttons for `Notes`, `Snippets`, and `Files`
- `public/app.js` contains `setActiveTab(tab)` logic and per-tab primary action switching

Practical validation result:
- could **not** verify real browser tab switching behavior because `GET /` fails with 500, so the UI shell does not load.

Result:
- **FAIL** (blocked by broken root page)

---

## PASS / FAIL matrix

- Start app locally — **PASS**
- Login succeeds with valid password — **PASS**
- Invalid login fails clearly — **PASS**
- Protected routes reject unauthenticated access — **PASS**
- Logout clears access — **PASS**
- Notes create/read/update/delete — **PASS**
- Snippets create/read/update/delete — **PASS**
- File upload — **PASS**
- File list — **PASS**
- File download — **FAIL**
- File delete — **PASS**
- Tab navigation behavior — **FAIL** (UI root page broken)
- Search/filter behavior — **PASS** at API level, limited in UI due root failure
- Basic edge-state handling — **PASS**

## Final assessment

Overall status: **FAIL**

Reason:
- The backend is close and most CRUD paths are working.
- But two blocking regressions remain in the current live implementation:
  1. the main UI entry point (`GET /`) fails with 500
  2. authenticated file download fails with 500

These issues prevent V2 from passing practical end-to-end validation for normal use.