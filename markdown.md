 BankAI — Project Charter & Sponsorship Proposal

**Passwordless banking with Verifiable Credentials and one-time agent tokens**


---

## 1. The Short Version

Banks lose billions every year to stolen passwords, stolen login sessions and fraud committed through accounts that were "properly" logged in. Now a new risk is arriving: **AI assistants that act for customers.** Today, the usual way to let an AI assistant touch a bank account is to hand it a long-lived key. If that key leaks, the thief has the customer's account until someone notices.

**BankAI shows a different way.** The customer holds a digital ID card from the bank in their phone. When any app or AI agent wants to do something, the customer approves *that exact action* on their phone. The bank then issues a **pass that works for about 90 seconds, for that one purpose, from that one network location.** There are no passwords to steal and no standing access to abuse.

BankAI is a working prototype of this idea. It has a bank server, a customer web app, an AI-agent simulator, and an iPhone wallet with a Home-Screen widget. We are seeking sponsorship to harden it from a hackathon prototype into a pilot a real bank could test.

---

## 2. The Problem in Plain English

| Today's weakness | What goes wrong |
|---|---|
| **Passwords and one-time SMS codes** | Can be phished, guessed, reused or intercepted. Customers get tricked into handing them over. |
| **Long-lived login sessions and API keys** | If stolen, they work for days or months, from anywhere. |
| **AI assistants given the customer's full login** | The assistant can do *everything* the customer can. There is no limit on what it may do, and no clear record of who did what. |
| **Weak audit trails** | After a fraud, it is hard to prove which action was approved by whom, and logs can be altered. |

AI agents make all of this worse, because they act fast, at scale and with little human supervision.

---

## 3. What BankAI Does

1. The bank issues the customer a **digital credential** (like a driver's licence for their account). It lives only in the customer's phone wallet.
2. When an app or AI agent wants to act (check a balance, move money, book travel), it asks the bank for permission.
3. The customer's phone shows **exactly what is being asked**, for example "TravelBot wants to search and book flights". The customer approves or denies.
4. If approved, the phone signs the approval with a key that never leaves the phone.
5. The bank checks everything and issues a **short-lived, single-purpose pass** to the agent.
6. The agent uses the pass. The bank checks it again on every request and writes a tamper-evident record.

**The agent never holds anything that outlives the job it was approved for.**

---

## 4. Why Large Consumers and Banks Should Care

**For banks and large financial institutions**
- **Less account-takeover fraud.** There is no password or reusable session to steal. Every sensitive action needs a fresh approval from the customer's own device.
- **A safe way to allow AI.** Banks can let customers use third-party assistants without giving those assistants the keys to the account.
- **Per-agent control.** One misbehaving agent can be switched off without affecting any other agent or logging the customer out.
- **Provable records.** Every action carries who approved it, which agent did it, what was allowed and what happened, in a record that shows tampering.
- **Built on open standards.** W3C Verifiable Credentials, OpenID for Verifiable Presentations (OID4VP), Model Context Protocol (MCP) and RFC 8693 token exchange. A bank is not locked into one vendor.

**For large consumers (corporates, payroll, travel, procurement and similar)**
- Employees and finance teams can use AI tools for payments and bookings under **spending and scope limits** set by the customer.
- Each AI action is traceable to an approval, which helps with audit and compliance reviews.
- Stolen credentials from a single tool cannot be replayed elsewhere.

**For customers**
- No passwords to remember. One tap on the phone to approve.
- Clear, plain-language consent: you see exactly what an agent is asking for.
- You can revoke any single agent at any time from the banking app.

---

## 5. The Components (Plain English)

| Component | What it is | In one line |
|---|---|---|
| **Bank Backend** | The server that issues credentials, checks approvals, issues passes and records everything | The bank's brain and gatekeeper |
| **Customer Banking Web App** | A website where customers see accounts, enrol agents, revoke them and read their audit trail | The customer's control panel |
| **Agent Simulator** | A stand-in for a third-party AI assistant | Proves any outside agent can use the same safe path |
| **iOS Wallet and Widget** | An iPhone app that holds the credential and signs approvals, plus a Home-Screen button for one-tap actions | The customer's ID card and approval button |
| **Docs** | Flow diagrams and design standards | How it all fits together |

---

## 6. How It Works (Technical Deep Dive)

### 6.1 Architecture

```
 Any agent (web, phone widget, 3rd-party AI)
        │ 1. "I want to do X"          ┌────────────────────────────────┐
        ├──────────────────────────────▶ Bank Backend (Node/Express)    │
        │                              │  · Challenge + nonce           │
        │ 2. Nonce + what's needed     │  · Presentation verifier       │
        ◀──────────────────────────────┤  · Scope calculator            │
        │                              │  · Token minting               │
 iOS Wallet ◀── 3. Deep link ──────────┤  · MCP tool server (/mcp)      │
   (P-256 key, holds credential)       │  · Risk evaluator              │
        │ 4. Customer approves,        │  · Hash-chained audit log      │
        │    wallet signs presentation │  · SQLite (demo) / Postgres    │
        └──────────────────────────────▶                                │
                                       │ 5. 90-second scoped token      │
 Agent ── 6. tool call + token ────────▶ 7. Re-check, run, record      │
                                       └────────────────────────────────┘
```

### 6.2 The Building Blocks

| Block | Plain English | Technical detail |
|---|---|---|
| **Verifiable Credential (VC)** | The bank-signed digital ID in the wallet | W3C VC as a JWT, signed RS256 by the bank (`did:web:bankai.com`). Lists the operations the customer may perform. Has a revocation status entry. Valid for one year. |
| **Wallet identity** | The phone's own cryptographic identity | A P-256 `did:key`. The private key stays in the phone. |
| **Presentation (VP)** | The customer's signed "yes, I approve" | JWT signed ES256 by the wallet. Names the bank as audience, carries the one-time nonce and the VC. |
| **Challenge and nonce** | A one-time question that stops replays | Random 128-bit value valid for 60 seconds, bound to the agent's identity, consumed on first use. |
| **Scoped access token** | The short-lived pass | RS256 JWT. Carries the allowed scopes, the user's wallet DID, the agent's DID (`act`), a unique ID (`jti`), the caller's IP (`cnf`) and a 90-second expiry. |
| **MCP server** | The list of bank "tools" an agent may call | JSON-RPC 2.0 at `/mcp`. Tools include balances, transactions, statements, transfers, profile, flight search and booking. Each tool maps to one scope. |

### 6.3 The Approval Pipeline (15 checks)

When the wallet returns a signed approval, the bank checks:

1. The nonce exists, is unexpired, is unused and belongs to this agent. It is then marked used.
2. The presentation has not been seen before (SHA-256 replay check).
3. The wallet's signature is valid, using the key decoded from the wallet's own `did:key`.
4. The audience is this bank, and the nonce inside matches.
5. The embedded credential was signed by the bank, has not expired and has not been revoked.
6. **Holder binding:** the wallet that signed the approval is the wallet the credential was issued to.
7. The agent is registered, active and not expired.
8. The user exists, and has explicitly **enrolled** this agent.
9. The enrolment (grant) is active and unexpired.
10. The permitted scope is calculated (see 6.4). If it is empty, the request is refused with a specific reason.
11. The token is minted and the presentation, token ID and IP are recorded.
12. An audit entry is written.

### 6.4 Layered Permissions (Scope Intersection)

The agent receives only what **every** layer allows:

```
effective permission =  what the agent asked for
                      ∩ what the customer's credential allows
                      ∩ what the bank approved for this agent
                      ∩ what the customer enrolled this agent for
```

Why it matters: a bug or compromise in one layer cannot widen access. Even if an agent asks for more, it receives only the overlap.

### 6.5 Checks on Every Tool Call

Each request at `/mcp` is verified again:
- Token signature and expiry (RS256 pinned).
- The wallet maps to a non-revoked credential and a real user.
- The agent is enrolled for this user.
- The token's scope covers the specific tool.
- **IP binding (DPoP-lite):** a token used from a different network origin is rejected.
- **Delegation depth limit:** agents can pass work on to sub-agents only a set number of levels deep.
- **Context risk score:** unusual hour, new IP address, rapid-fire requests and missing client details raise a score. High scores are blocked.
- **Audit trail, three ways:** a machine log (tool, arguments, duration, risk score), a customer-facing hash-chained log, and a provenance record (which prompt led to this action).

### 6.6 Tamper-Evident Audit

Each customer-facing audit row stores `SHA-256(previous hash + this entry)`. Editing or deleting any row breaks every row after it. A verifier endpoint walks the chain on demand.

### 6.7 Two Doors, One Policy

- **External agents** (third-party AI): must go through the phone wallet approval and the full pipeline above.
- **Internal assistant** (the bank's own SmartChat): the customer is already signed in, so it uses RFC 8693 token exchange to mint a 90-second, per-operation token without a wallet prompt. Every operation gets its own token and its own audit record.

### 6.8 Defence in Depth

| Threat | Mitigation |
|---|---|
| Replay of an approval | Nonce is single-use, with a 60-second life. Presentation hash is stored. Duplicates are rejected. |
| Stolen token | 90-second life, scope-limited, bound to a network origin. |
| Over-powered agent | Four-layer scope intersection. Each agent has its own allowlist. |
| Compromised agent | The customer or the bank can revoke that one agent. Others keep working. |
| Stolen or fake credential | Bank signature, revocation list lookup and holder binding to the phone's key. |
| Log tampering | Hash-chained audit log with a verifier. |
| Risky behaviour | Context scoring on every call. |
| Contact-detail hijack | Email and phone changes need a second confirmation code. |
| Card misuse | Booking re-checks that the card belongs to the user and has credit. |

---

## 7. Honest Status: What Is Proven and What Needs Work

We believe credibility with sponsors depends on being clear about this.

**Proven in the prototype**
- The full approve-then-act pipeline across web, agent simulator and iOS wallet and widget.
- Standards-based credential, presentation, token and tool-call formats.
- The layered permission model, with replay and revocation checks.
- The tamper-evident audit design.
- The backend TypeScript compiles cleanly.

**Found in our own internal security review and planned for the first funded phase**

| Area | Gap | Planned fix |
|---|---|---|
| Wallet trigger endpoint | Built unsafely and can be abused to run commands on the server | Remove from production. Require authentication. Use safe process calls. |
| Secrets | A demo default signing secret is used when no environment is set | Fail closed. Require secrets from a vault or HSM. |
| Transfer limits | The per-agent and per-credential dollar caps are defined but not enforced on transfers | Enforce caps and make debits and credits one atomic transaction. |
| Booking amounts | The price comes from the agent and is not validated | Price server-side from the search result. Reject non-positive amounts. |
| Profile changes | The one-time code is returned to the agent that asked for it | Deliver the code only to the customer's verified channel. |
| Agent identity | Agents are identified by a name but do not prove they hold a key | Require signed client authentication (private-key JWT or mTLS). |
| Token handling | Tokens are reusable for their 90 seconds. The token pickup endpoint has no caller check | Enforce one-time use. Authenticate the pickup. Bind to the agent's origin, not the wallet's. |
| Network origin | The "client IP" can be spoofed through a forwarding header | Trust only a configured proxy. Consider proof-of-possession (DPoP) keys. |
| Permission recheck | Enrolment expiry and function lists are not re-checked on each call | Apply the full intersection on every call. |

These are well-understood fixes and are the reason for the funded hardening phase. Today BankAI is a **reference prototype**, not a production-ready system.

---

## 8. Objectives and Success Measures

| Objective | Measure of success |
|---|---|
| Production-grade security | All Section 7 gaps closed. Independent penetration test with no critical or high findings. |
| Prove it reduces fraud | Controlled pilot comparing account-takeover and unauthorised-agent-action attempts against a baseline. |
| Prove it works for real agents | At least three independent third-party agents integrated through the open MCP interface. |
| Bank-ready platform | Database moved to Postgres, keys in an HSM, high-availability deployment, monitoring. |
| Industry adoption | Published reference specification and open conformance tests. Engagement with standards bodies. |

---

## 9. Scope

**In scope:** credential issuance and revocation, wallet approval, scoped tokens, tool server, audit, risk scoring, customer controls, hardening and pilot.

**Out of scope for this phase:** full core-banking integration, card-network integration, regulatory licensing, Android wallet (planned next).

---

## 10. Roadmap

| Phase | What happens | Outcome |
|---|---|---|
| **0. Prototype (done)** | Dannython build of backend, web app, agent simulator, iOS wallet and widget | Working end-to-end demo |
| **1. Harden** | Close the security gaps, add automated security tests, external penetration test | Security baseline a bank's reviewers can trust |
| **2. Production foundations** | Postgres, HSM key custody, monitoring, rate limiting, Android wallet | Deployable platform |
| **3. Pilot** | Run with a partner bank or a corporate programme, measure fraud outcomes | Evidence and case studies |
| **4. Open the standard** | Publish the specification and conformance suite, onboard more agents and banks | Industry adoption |

*Timelines and budget figures to be set with sponsors.*

---

## 11. Risks and How We Handle Them

| Risk | Handling |
|---|---|
| Regulators want proof before approval | Pilot data, independent testing and alignment with open standards from the start |
| Customer adoption of a wallet | One-tap approvals and the Home-Screen widget keep effort lower than passwords plus codes |
| Phone loss or theft | Credential revocation and re-issuance, plus device biometrics. Recovery flow to be designed in Phase 1. |
| Standards still evolving | Use open, widely backed standards and keep the design modular |
| Integration cost for banks | The wallet is an ordinary client of the same MCP interface as any other agent. No special back door. |

---

## 12. Team and Governance

*To be completed:* project sponsor, technical lead, security lead, partner-bank liaison, steering committee and review cadence.

---

## 13. What We Are Asking For

We are seeking sponsors who can provide one or more of the following:

1. **Funding** for Phases 1 to 3 (security hardening, production foundations and a pilot). *Amount: to be agreed.*
2. **A pilot partner:** a bank, card programme or corporate that will run BankAI with real users in a controlled setting.
3. **Independent security testing** and compliance guidance.
4. **Standards and industry introductions** to help turn the design into a shared reference.

**What sponsors receive:** early access to a working reference design, recognition as founding sponsors, input on the roadmap and a head start on securing AI-driven banking.

---

## 14. The Big Idea

Passwords were designed for people at keyboards. The next decade of banking will be run partly by software acting for people. BankAI shows a path where **every action is approved by the person, limited to what was approved, lasts only as long as needed, and leaves a record nobody can quietly rewrite.** If a bank can offer that, fraud gets harder, AI becomes safe to allow, and customers keep control.

---

Claims about fraud reduction are objectives to be proven in the pilot, not results already measured.*
