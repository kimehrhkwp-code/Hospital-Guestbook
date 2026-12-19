# Security Specification: 병원 방명록 (Hospital Guestbook)

## 1. Access Model & Product Requirement
- The user explicitly prohibited login (`로그인 기능은 넣지 마`).
- No PII (email, phone, address, patient ID) is collected or stored.
- Collection `/guestbookEntries/{entryId}` is a **public, append-only** guestbook feed.
- Reads (`get`, `list`) are intentionally public with bounded pagination (`limit <= 50`).
- Writes (`create`) are strictly validated against `GuestbookEntry` schema and server timestamp (`request.time`).
- Mutations (`update`, `delete`) are denied unconditionally (`if false`) so anonymous visitors cannot alter or erase existing messages.

## 2. Data Invariants
1. Every document ID in `/guestbookEntries/{entryId}` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
2. Every document must contain **only** and **all** of: `authorName`, `message`, `createdAt`.
3. `authorName` must be a string with length `1..30` and non-empty after `.trim()`.
4. `message` must be a string with length `1..200` and non-empty after `.trim()`.
5. `createdAt` must be a Firestore timestamp strictly equal to `request.time`.
6. Unbounded `list` queries (missing `limit` or `limit > 50`) are rejected.
7. All other collections and subcollections are denied by the top-level catch-all rule.

## 3. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow field injection**: `{ authorName: "홍길동", message: "감사합니다", createdAt: serverTimestamp(), isAdmin: true }`
2. **Blank authorName (whitespace)**: `{ authorName: "   ", message: "감사합니다", createdAt: serverTimestamp() }`
3. **Blank message (whitespace)**: `{ authorName: "홍길동", message: "   \n  ", createdAt: serverTimestamp() }`
4. **Oversized authorName (> 30 chars)**: `{ authorName: "가".repeat(31), message: "감사합니다", createdAt: serverTimestamp() }`
5. **Oversized message (> 200 chars)**: `{ authorName: "홍길동", message: "가".repeat(201), createdAt: serverTimestamp() }`
6. **Wrong type authorName (number)**: `{ authorName: 12345, message: "감사합니다", createdAt: serverTimestamp() }`
7. **Wrong type message (array)**: `{ authorName: "홍길동", message: ["감사합니다"], createdAt: serverTimestamp() }`
8. **Spoofed client timestamp**: `{ authorName: "홍길동", message: "감사합니다", createdAt: new Date("2020-01-01") }`
9. **Missing required field (`message`)**: `{ authorName: "홍길동", createdAt: serverTimestamp() }`
10. **Poisoned document ID (> 128 chars or invalid chars)**: doc ID `"bad$id!"` or `"a".repeat(200)`
11. **Anonymous update attempt**: updating an existing entry's `message`
12. **Anonymous delete attempt**: deleting an existing entry

## 4. Red Team Review Notes
- No `allow update` or `allow delete` exists anywhere in the ruleset.
- No PII fields exist in `GuestbookEntry`.
- `request.query.limit != null && request.query.limit <= 50` enforces bounded reads on `allow list`.
- No `request.resource` references appear inside `get`, `list`, or `delete`.
- Evaluation order checks static schema (`isValidId`, `isValidGuestbookEntry`) with zero DB lookups (Denial-of-Wallet safe).
