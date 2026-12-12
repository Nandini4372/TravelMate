// Security rules verification cases matching security_spec.md ("Dirty Dozen" Payloads)
// Designed for @firebase/rules-unit-testing verification against firestore.rules.

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated trip create', collection: 'trips', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email trip create', collection: 'trips', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Spoofed ownerId on trip create', collection: 'trips', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field isAdmin on user profile', collection: 'users', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field on trip create', collection: 'trips', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Invalid/oversized tripId path variable', collection: 'trips', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client-forged createdAt timestamp', collection: 'trips', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Cross-user PII get on /users/{other}', collection: 'users', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Blanket list on /users', collection: 'users', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unscoped list on /trips', collection: 'trips', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Cross-user update/delete on /trips/{other}', collection: 'trips', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Immutable ownerId/createdAt mutation on update', collection: 'trips', op: 'update', expected: 'PERMISSION_DENIED' },
] as const;
