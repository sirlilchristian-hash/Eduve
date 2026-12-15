# Eduve Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Identity Integrity**: Every document in `subscriptions`, `orders`, `aidApplications`, and `users/{userId}/private/{docId}` MUST carry `ownerId == request.auth.uid` on creation, and `ownerId` is immutable on update.
2. **Verified Users Only**: All user-generated writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: Collections storing phone numbers, emails, or physical addresses (`users/{userId}/private`, `subscriptions`, `orders`, `aidApplications`) MUST reject `get` and `list` requests from any user who is neither the document owner nor a verified admin.
4. **Temporal Integrity**: `createdAt` and `updatedAt` MUST match `request.time` on creation; `createdAt` is immutable on update and `updatedAt` MUST equal `request.time`.
5. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, or an aid application reaches `approved`, `dispatched`, or `declined`, non-admin users cannot modify the record.
6. **Strict Schema Keys & Size Bounds**: Every write validates exact required/allowed keys (`hasAll` + `hasOnly`), type safety, string lengths, numeric ranges, and regex patterns (`^[a-zA-Z0-9_\\-]+$`, `^\\+?[0-9]{9,15}$`).
7. **Admin-Only Catalog & Events**: Only verified admins (`sirlilchristian@gmail.com` or records in `/admins/{uid}`) may create, update, or delete `/events` and `/duvets`.
8. **Encrypted Admin Credentials**: `/adminCredentials/{credId}` stores only AES-256-GCM ciphertexts and salted `scrypt` hashes (never plaintext passwords) and is readable/writable strictly by verified admins (`isAdmin()`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Identity Spoof on Aid Application**: Authenticated user A creates `/aidApplications/app1` with `ownerId: "user_B"`.
2. **Shadow Field Injection on Order**: Authenticated user creates `/orders/ord1` with valid fields plus `"isPaid": true` or `"discountOverride": 100`.
3. **Unverified Email Write**: User with `email_verified: false` tries to create `/subscriptions/sub1`.
4. **Email Spoofing Admin Bypass**: User with `email: "sirlilchristian@gmail.com"` and `email_verified: false` attempts to update `/aidApplications/app1` status to `"approved"`.
5. **PII Cross-User Get**: Authenticated user B attempts `get(/subscriptions/sub_belonging_to_A)`.
6. **Blanket List Query Scraping**: Authenticated user B attempts `list(/aidApplications)` without `where("ownerId", "==", B.uid)`.
7. **State Shortcutting on Order Create**: Authenticated user creates `/orders/ord2` with `status: "delivered"` instead of `"pending"`.
8. **State Shortcutting on Aid Application Update**: Applicant updates their own `/aidApplications/app2` setting `status: "approved"`.
9. **Terminal State Mutation**: Applicant attempts to edit `situationSummary` after their `/aidApplications/app3` is `"approved"`.
10. **ID Poisoning**: Attacker attempts `create` on `/orders/` with a 500-character document ID containing `$` or `/` characters.
11. **Timestamp Forgery**: User submits `createdAt` set to a past client date instead of `request.time`.
12. **Array Exhaustion**: User submits `/subscriptions/sub2` with `eventIds` containing 50 items (exceeding max 20) or non-string elements.
