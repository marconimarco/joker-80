# Security Specification & Payload-First Security TDD (`JOKER 80 Quantum Control Panel`)

## 1. Data Invariants
1. **Unauthenticated Denial**: No unauthenticated or unverified-email request can read or write `/users`, `/telemetryRecords`, `/plantOverrides`, or `/admins`.
2. **Ownership & Anti-Spoofing**: Every write to `/users/{userId}`, `/telemetryRecords/{recordId}`, or `/plantOverrides/{overrideId}` requires `ownerUid == request.auth.uid` (or `uid == request.auth.uid`) and prevents re-assigning ownership on updates.
3. **Privilege Escalation Block**: Non-admin users can only create `/users/{userId}` with `role == 'operator'`, and cannot mutate `role`, `uid`, or `createdAt` on updates. Only verified admins (`mrcmrcn@gmail.com` or `/admins/{uid}`) may grant or alter elevated roles.
4. **Strict Key & Size Bounds**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, strict `isValidId()` on document IDs, and bounded string/number/list constraints synchronized with `firebase-blueprint.json`.
5. **Temporal Integrity**: `createdAt == request.time` on create, `createdAt == existing().createdAt` on update, and `updatedAt == request.time` on both create and update.
6. **Zero Client Query Delegation**: Every `allow list` validates `resource.data` directly without performing `get()` or `exists()` reads.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Telemetry Read/Write**: Read or write `/telemetryRecords/rec-1` when `request.auth == null`.
2. **Unverified Email Spoof**: Write `/users/uid1` with `request.auth.token.email == 'mrcmrcn@gmail.com'` and `request.auth.token.email_verified == false`.
3. **Self-Assigned Admin Role**: Create `/users/attackerUid` with `{ role: 'admin', uid: 'attackerUid' }` as a non-admin user.
4. **Role Escalation Update**: Update `/users/userUid` changing `role` from `'operator'` to `'admin'`.
5. **Ghost Field Shadow Write**: Create `/telemetryRecords/rec-2` with all required fields plus `{ ghostAdminFlag: true }`.
6. **ID Poisoning**: Create `/telemetryRecords/` with a 200-char ID or invalid characters `bad/id$123`.
7. **Owner UID Spoofing**: Create `/telemetryRecords/rec-3` with `ownerUid: 'victimUid'` while signed in as `'attackerUid'`.
8. **Immutable Timestamp Tampering**: Create `/telemetryRecords/rec-4` with client-forged `createdAt: '2020-01-01'` instead of `request.time`.
9. **Cross-User PII Read**: Non-admin user tries `get` on `/users/otherUserId`.
10. **Blanket List Scraping**: Non-admin user tries unconstrained `list` on `/telemetryRecords` where docs belong to other `ownerUid`.
11. **Array Exhaustion**: Create `/plantOverrides/ov-1` with `fileNames` containing 15 items (exceeds `size() <= 10` bound).
12. **Type/Bound Poisoning on Update**: Update `/telemetryRecords/rec-1` setting `stabilimentoNome` to a 500-char string (exceeds `maxLength: 160`) or negative `indiceSaluteGlobale`.
