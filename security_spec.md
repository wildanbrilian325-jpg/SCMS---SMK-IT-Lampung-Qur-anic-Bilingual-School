# SCMS Security Specification

## 1. Core Data Invariants
1. **Verified Identity**: Every authenticated write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **RBAC Ground Truth**: Roles live exclusively in `/users/{uid}.role`, with bootstrap Superadmin locked to verified email `wildanbrilian325@gmail.com`. Users cannot self-assign privileged roles on create or modify `role`/`active` on update.
3. **Immutable Point Ledger**: `/point_transactions` is strictly append-only (`allow update, delete: if false;`). Point adjustments must be new `PENYESUAIAN` records.
4. **Immutable Audit Logs**: `/activity_logs` and `/counseling_access_logs` are strictly append-only (`allow update, delete: if false;`).
5. **Confidential Counseling Isolation**: `/counseling_records` can only be read/written by `BK` or `SUPERADMIN`. Parents (`WALI_SANTRI`), students (`SANTRI`), teachers, and musyrif receive `PERMISSION_DENIED`.
6. **Violation Verification Gate**: Violations cannot alter student official points directly when created by reporters; only verified approvals by `ADMIN_KESISWAAN`, `SUPERADMIN`, or `PIMPINAN` update official points.
7. **PII Protection**: `/users/{uid}` is readable only by the owner, `SUPERADMIN`, `PIMPINAN`, or `ADMIN_KESISWAAN`.
8. **Size & ID Poisoning Guards**: Every document ID validated with `isValidId()` and every string bounded with `.size() <= MAX`.

## 2. "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/santri/{id}`.
2. Self-elevation on `/users/{uid}` creation (`{ role: "SUPERADMIN" }`).
3. Updating own `/users/{uid}` to change `role` from `SANTRI` to `ADMIN_KESISWAAN`.
4. `WALI_SANTRI` reading `/counseling_records/{id}`.
5. `SANTRI` reading another student's `/santri/{otherId}` PII or updating points directly.
6. Deleting an entry from `/point_transactions/{txId}`.
7. Updating an entry in `/activity_logs/{logId}`.
8. Unverified email (`email_verified: false`) writing to `/reward_records/{id}` using spoofed admin email.
9. Injecting a 1.5KB document ID into `/reward_records/{badId}`.
10. Injecting a shadow field `{ isVerified: true, hack: "x" }` on `/reward_records/{id}` creation.
11. `SANTRI` directly approving their own `/violation_records/{id}` (`status: "DITOLAK"`).
12. `MUSYRIF` deleting `/system_settings/global` or changing point weights.
