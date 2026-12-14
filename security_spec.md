# AJN PDF Firestore Security Specification

## 1. Data Invariants
1. **Strict Admin Gate (`isAdmin()`)**: Administrative mutations, draft posts, analytics aggregates, and audit logs require `request.auth != null`, `request.auth.token.email_verified == true`, and either the verified primary admin email or an existing `/admins/$(request.auth.uid)` record.
2. **Draft Isolation on `/posts/{postId}`**: Unauthenticated visitors and static build readers may ONLY `get` or `list` documents where `resource.data.status == 'published'`. Draft posts (`status == 'draft'`) are strictly inaccessible without `isAdmin()`.
3. **Immutable Attribution & Creation Timestamps**: `posts.author` is locked to `'Anjan Kumar'`; `posts.authorUid` and `posts.createdAt` cannot be modified after creation.
4. **Server Timestamp Enforcement**: Every create/update validates `== request.time` on server timestamps (`updatedAtServer`, `updatedAt`, `createdAt`).
5. **Bounded Types & No Shadow Fields**: Every collection enforces exact `keys().hasAll(...)`, `keys().hasOnly(...)`, string `.size()` bounds, regex pattern checks on IDs/slugs/dates, and list size bounds (`faq.size() <= 20`).
6. **Immutable Audit Trail**: `/admin_activity/{activityId}` allows creation only by `isAdmin()` with `actorUid == request.auth.uid`; updates and deletes are permanently denied.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Draft Read**: `get /posts/draft-guide` without auth -> `PERMISSION_DENIED`.
2. **Unauthenticated Draft List**: `list /posts` querying drafts without auth -> `PERMISSION_DENIED`.
3. **Unverified Email Admin Spoof**: Sign in with `email == 'anjanpatel324@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Post Create**: Include unexpected key `isVerified: true` -> `PERMISSION_DENIED` (`hasOnly` check).
5. **Author Spoofing on Post Create**: Set `author: 'Other Person'` or `authorUid: 'other_uid'` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Create `/posts/invalid_ID_with_150_chars...` or uppercase slug -> `PERMISSION_DENIED` (`isValidId` + slug regex).
7. **Timestamp Forgery**: Create `/posts/valid-slug` with client-supplied past/future `updatedAtServer` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: Update `/posts/valid-slug` attempting to change `createdAt` or `authorUid` -> `PERMISSION_DENIED`.
9. **Privilege Escalation on `/admins/{uid}`**: Attempt client `create` or `update` on `/admins/my-uid` -> `PERMISSION_DENIED`.
10. **Audit Log Tampering**: Attempt `update` or `delete` on `/admin_activity/{id}` -> `PERMISSION_DENIED`.
11. **Unbounded Array Resource Exhaustion**: Create post with `faq` array of 25 items or non-map first element -> `PERMISSION_DENIED`.
12. **Public Analytics Read/Write**: Unauthenticated `get`/`list`/`write` on `/daily_stats/{id}` or `/tool_stats/{id}` -> `PERMISSION_DENIED`.
