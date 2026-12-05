# CrewHub Security Specification (Phase 0)

## Data Invariants
1. **Default Deny**: Any unmatched path in Firestore must return `PERMISSION_DENIED`.
2. **Email Verification**: Every authenticated read/write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Admin Boundary**: Only the bootstrapped admin (`fabio.bellarosa@rtc-spa.it`) or users registered in `/admins/{uid}` can manage people, clients, monthConfigs, settings, and shift generation/publication.
4. **Publication Gate**: Colleagues can read `/shifts/{shiftId}` ONLY when `resource.data.email == request.auth.token.email && resource.data.pub == true`. Unpublished draft shifts must always be denied to non-admins.
5. **PII Isolation**: `/people/{personId}` is strictly restricted to admins or the owning colleague (`resource.data.email == request.auth.token.email`). Colleagues may update only their personal contact fields (`d`, `updatedAt`) and can never mutate contract hours, balances, role, or email. Non-PII roster info lives in `/directory/{personId}`.
6. **Request Integrity**: A colleague can create `/requests/{requestId}` only with `authorEmail == request.auth.token.email` and initial status `attesa admin` or `attesa collega`. Only the target colleague (`targetEmail`) can advance `attesa collega` -> `attesa admin | rifiutata`. Terminal states (`approvata`, `rifiutata`, `non valida`) cannot be altered by non-admins.
7. **Temporal & ID Integrity**: All document IDs must match `^[a-zA-Z0-9_\\-]+$` (max 128 chars). `createdAt` is immutable and must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.

## Dirty Dozen Adversarial Payloads
1. Unverified email spoof (`email_verified: false`, `email: 'fabio.bellarosa@rtc-spa.it'`) attempting admin read on `/people`. -> **DENIED**
2. Colleague reading unpublished shift (`pub: false`, matching `email`) on `/shifts`. -> **DENIED**
3. Colleague reading another colleague's `/people/{otherId}` PII document. -> **DENIED**
4. Colleague updating `cap`, `fer`, `per`, `s0`, `bo`, or `act` on their own `/people/{id}`. -> **DENIED**
5. Colleague writing a shadow field `isAdmin: true` in `/people/{id}` update. -> **DENIED**
6. Colleague creating a `/requests/{id}` with `status: 'approvata'` (state shortcutting). -> **DENIED**
7. Colleague creating a `/requests/{id}` impersonating another colleague's `authorEmail`. -> **DENIED**
8. Third-party colleague accepting someone else's `attesa collega` swap request. -> **DENIED**
9. Colleague modifying an already `approvata` request back to `attesa admin`. -> **DENIED**
10. Colleague listing `/requests` without filtering to `authorEmail` or `targetEmail`. -> **DENIED**
11. Colleague injecting a 1MB string into `note` or path ID `../../admins/evil`. -> **DENIED**
12. Colleague reading `/clients/{id}` or `/monthConfigs/{id}`. -> **DENIED**
