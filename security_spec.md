# TravelMate Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read (`get`) and written by the authenticated, email-verified user whose `request.auth.uid == userId`. Collection listing on `/users` is strictly denied to prevent PII enumeration.
2. A `TripPlan` document at `/trips/{tripId}` must belong to a verified authenticated creator (`ownerId == request.auth.uid`), with `id == tripId` matching `^[a-zA-Z0-9_\-]+$` and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. Collection listing on `/trips` is strictly scoped to `resource.data.ownerId == request.auth.uid` so travelers can only query their own trips.
4. Single-document `get` on `/trips/{tripId}` is permitted when `resource.data.isPublic == true` (enabling shareable trip links) or when `request.auth.uid == resource.data.ownerId`.
5. Immutable ownership and creation metadata (`id`, `ownerId`, `createdAt`) cannot be altered on update, and every update uses explicit `affectedKeys().hasOnly(...)` allowlists paired with full `isValidTripPlan(incoming())` schema validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated create on `/trips/trip1` -> PERMISSION_DENIED
2. Unverified email user create on `/trips/trip1` -> PERMISSION_DENIED
3. Spoofed `ownerId` (`ownerId: "victim_uid"`) on create -> PERMISSION_DENIED
4. Shadow field injection (`isAdmin: true`) on `/users/{uid}` -> PERMISSION_DENIED
5. Shadow field injection (`verifiedPartner: true`) on `/trips/{tripId}` -> PERMISSION_DENIED
6. Oversized document ID (`150` chars or invalid characters `../`) -> PERMISSION_DENIED
7. Forged client timestamp (`createdAt` != `request.time`) -> PERMISSION_DENIED
8. Cross-user `get` on `/users/{victimUid}` -> PERMISSION_DENIED
9. Blanket `list` query on `/users` -> PERMISSION_DENIED
10. Unscoped `list` query on `/trips` without `ownerId == uid` filter -> PERMISSION_DENIED
11. Cross-user `update` or `delete` on `/trips/{victimTripId}` -> PERMISSION_DENIED
12. Mutating immutable `ownerId` or `createdAt` during `update` on own trip -> PERMISSION_DENIED
