---
title: Edge Auth in HAProxy with Lua
date: 2026-12-04
category: Edge · HAProxy
summary: Moving token verification into HAProxy Lua scripts to remove redundant login hops for premium hospital tenants.
---

When platform tools like GitLab, Discourse, and Grist sit behind a reverse proxy, bouncing every unauthenticated or token-bearing request through a separate Python auth hop adds latency and another failure point.

## Moving verification to the proxy edge

Instead of proxying every check through an application server, we wrote independent **Lua** auth logic directly inside **HAProxy**:

- **Token inspection at the edge:** HAProxy inspects incoming session/JWT headers in Lua before routing upstream.
- **Tenant-aware routing:** Premium hospital AMCs bypass redundant login hops when valid session state is already established.
- **Clean fallback:** Unauthenticated or expired requests still redirect cleanly to the centralized Django SSO flow.

## Paired with a tooling sync microservice

For internal platform tools (GitLab, Discourse, Grist), a dedicated microservice synchronized user provisioning, ACLs, and login state with central auth so hospital admins never managed duplicate user lists.
