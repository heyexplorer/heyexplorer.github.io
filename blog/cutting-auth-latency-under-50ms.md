---
title: Cutting Auth Latency from 300ms to Under 50ms
date: 2026-12-04
category: Auth · Performance
summary: How a cache gateway, PgBouncer connection pooling, and WSGI/DB tuning cut multi-tenant auth latency under 50ms and dropped error rates by ~95%.
---

Every authenticated request across a multi-tenant hospital platform touches the auth boundary. When the central Django auth service was handling OTP, TOTP, SSO, and token validation directly against Postgres on every hop, tail latency hovered around **300ms** and burst traffic caused connection spikes.

## Where the 300ms went

Profiling the request path surfaced three compounding bottlenecks:

1. **Cold DB connections per worker:** Short-lived connections and high concurrency exhausted Postgres `max_connections` under bursts.
2. **Repeated session & RBAC lookups:** Services re-validated the same active tokens and tenant permissions on every request.
3. **WSGI worker blocking:** Synchronous upstream and database waits starved workers during peak onboarding windows.

## The fix

- **Cache gateway in Redis:** Cached verified token claims and tenant RBAC lookups with short TTLs and explicit revocation keys on logout or role changes.
- **PgBouncer in transaction pooling mode:** Kept Postgres connection counts flat even during traffic spikes across AMCs.
- **DB & WSGI tuning:** Eliminated redundant N+1 permission queries, added targeted indexes, and tuned worker concurrency to match CPU/IO profiles.

```text
Client -> HAProxy -> Cache Gateway (Redis hit: <10ms)
                         └─ miss -> Django Auth -> PgBouncer -> Postgres
```

## Result

Auth latency dropped from **300ms to under 50ms**, and auth error rates fell by **~95%** during onboarding spikes.
