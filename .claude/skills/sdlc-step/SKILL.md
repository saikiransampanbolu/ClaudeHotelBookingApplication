---
name: sdlc-step
description: Run one Agentic SDLC step for the hotel booking app (requirements, architecture, design-review, impl-plan, implement, review, verify, pr) or the whole pipeline (orchestrate), and write its artifact into docs/. Maps each step to its agent and instructions file, checks entry gates, delegates, verifies the artifact and reports the verdict.
---

# sdlc-step — run one SDLC step (or the whole pipeline)

Usage: `/sdlc-step <step> [notes]` where `<step>` is one of `requirements`, `architecture`, `design-review`, `impl-plan`, `implement`, `review`, `verify`, `pr`, `orchestrate`. Anything after the step name is extra context to pass to the agent (e.g. "revise for DR-02"). If the step is missing or unknown, list the valid steps and ask which one.

## 1. Step map

| Step | Agent (`.claude/agents/<name>.agent.md`) | Instructions (`.claude/instructions/`) | Artifact | Hand-off |
|------|------|------|------|------|
| requirements | requirements-agent | requirements-agent-instructions.md | `docs/requirements.md` | architecture |
| architecture | architecture-agent | architecture-agent-instructions.md | `docs/architecture.md` | design-review |
| design-review | design-review-agent | design-review-agent-instructions.md | `docs/design-review.md` | architecture (if changes) else impl-plan |
| impl-plan | impl-planning-agent | impl-planning-agent-instructions.md | `docs/impl-plan.md` | implement |
| implement | implementation-agent | implementation-agent-instructions.md | `server/`, `client/` (+ tests) | review |
| review | code-review-agent | code-review-agent-instructions.md | `docs/review.md` | implement (if fixes) else verify |
| verify | testing-agent | testing-agent-instructions.md | `docs/verification.md` | pr (PASS) else implement |
| pr | pr-agent | pr-agent-instructions.md | `docs/PR.md` | user |
| orchestrate | orchestrator-agent | orchestrator-agent-instructions.md | all of the above | user |

## 2. What each agent does (summary — the instructions file is authoritative)

- **requirements-agent** — Turns the brief into numbered `FR-xx` / `NFR-xx` with Given/When/Then acceptance criteria, lists assumptions (tax, cancellation tiers, time zone, limits — destined for `server/src/config.js`), out-of-scope items and open questions. Defines *what*, never *how*.
- **architecture-agent** — Designs components (Express + `node:sqlite` API, React + Vite SPA), data model (`booking_nights` with `UNIQUE(room_id, night)`, computed availability), booking transaction, API contract and error shape, RBAC/security, payment flow with no card data stored, FR→design traceability and a revision log.
- **design-review-agent** — Critiques the architecture across coverage, consistency, concurrency/double-booking, security, data integrity, error handling, scalability, testability and simplicity. Findings `DR-xx` with severity (blocker/major/minor) and a required change. Verdict APPROVED / APPROVED-WITH-CHANGES / REJECTED. Does not edit the architecture.
- **impl-planning-agent** — Produces ordered tasks `T-xx` (goal, files, FRs, dependencies, steps, proving test, done criteria) that keep `npm test` green after each task, a risk register (concurrency, payments, dates, money) and a requirement→task→test table.
- **implementation-agent** — Implements tasks in plan order, test first, with the coding rules (integer cents, `YYYY-MM-DD`, UTC ISO, parameterised SQL, validated input, no card data persisted or logged, config-only assumptions, explicit handling of the `UNIQUE` violation). Records deviations in `impl-plan.md`. Ends with `npm test` and `npm run build` passing.
- **code-review-agent** — Read-only review of the diff against correctness, security, error handling, test coverage, clarity, DRY, dependency safety (`npm audit`), conventions and client quality. Findings `CR-xx` with `file:line`, severity and fix. Verdict PASS / PASS-WITH-FIXES / FAIL.
- **testing-agent** — Runs `npm test` and `npm run build`, confirms unit / API integration / concurrency tests ran, maps every FR to a test, spot-checks edge cases and conventions, checks docs quality, re-runs the concurrency test for flakiness. Raw output plus PASS / FAIL verdict. Does not edit code.
- **pr-agent** — Checks gates, writes `docs/PR.md` (Summary, Changes Made, Test Evidence, Known Limitations, Reviewer Checklist), verifies no secrets are staged, commits, and opens a PR only when the user asks.
- **orchestrator-agent** — Runs the eight steps in order, briefs each agent, independently verifies each artifact, enforces gates and the 3-iteration loop cap, and reports after every step.

## 3. Entry gates (check before delegating; stop and report if unmet)

| Step | Required before starting |
|------|------|
| requirements | A brief or user request exists. |
| architecture | `docs/requirements.md` complete (no placeholders). On revision: `docs/design-review.md` with findings. |
| design-review | `docs/requirements.md` and `docs/architecture.md` exist. |
| impl-plan | Design review verdict is APPROVED, or all required changes are applied to the architecture. Not REJECTED. |
| implement | `docs/impl-plan.md` exists; baseline `npm test` recorded. On fixes: the `review.md` / `verification.md` findings to address. |
| review | Implementation complete; `npm test` passing. |
| verify | Code review verdict is not FAIL and PASS-WITH-FIXES items are resolved. |
| pr | `docs/review.md` verdict is not FAIL **and** `docs/verification.md` verdict is PASS. |
| orchestrate | Brief available; current state of `docs/` assessed so completed steps are resumed, not redone. |

## 4. Workflow

0. **Session state.** Read `.claude/session/STATE.md`. If its Stage differs from the requested step, say so before proceeding. When the step finishes (step 7), update Stage, Active doc, Loop iteration and Next step in STATE.md (pointers only; never copy doc content).
1. **Resolve the step** using the map above. Read `CLAUDE.md` Rules and the prior artifacts the step needs (requirements → architecture → design-review → impl-plan → review → verification).
2. **Check the entry gate.** If it fails, report what is missing and which step should run first. Do not proceed.
3. **Delegate** to the mapped agent (Agent tool, `subagent_type` = agent name). The brief must name: the step, the instructions file to follow, the prior artifacts to read, the single output to produce, the revision/iteration number, and any findings to address. Produce only that step's artifact.
4. **Verify the result yourself** — do not rely on the agent's summary:
   - the artifact exists, is non-empty and contains no `TBD` / `TODO` / placeholder text;
   - verdict steps (design-review, review, verify) end with a verdict line in the allowed vocabulary;
   - for **implement**, run `npm test` and `npm run build` and confirm both pass; the work followed `impl-plan.md` order and tests stayed green after each task.
5. **Apply the gate or loop** from section 5 based on the verdict.
6. **Commit** only when the user has asked for commits, with a message naming the step, e.g. `docs: architecture rev 2`, `feat: implement T-01..T-05`, `docs: add verification report`. Never stage `.env`, `*.db`, tokens or other secrets.
7. **Report** to the user in a few lines: step, artifact path, verdict or key counts, loop iteration, and the next step.

## 5. Gates and loops

| Result | Next |
|------|------|
| design-review APPROVED | impl-plan |
| design-review APPROVED-WITH-CHANGES / REJECTED | architecture (pass findings), then design-review again |
| review PASS | verify |
| review PASS-WITH-FIXES / FAIL | implement (pass findings), then review again |
| verify PASS | pr |
| verify FAIL | implement (pass blocker list), then review and verify again |

- Cap each loop at **3 iterations**; then stop and escalate to the user with unresolved findings and a recommendation.
- If an agent finds an upstream defect (e.g. an architecture gap during implementation), route it to the owning step instead of patching locally.
- `orchestrate` runs all steps in order using these rules; never skip a step or gate, and never run dependent steps in parallel.

## 6. Project rules every step must respect (from `CLAUDE.md`)

- Money is integer cents; dates are `YYYY-MM-DD` hotel-local; timestamps are UTC ISO.
- Never persist or log card numbers; never commit `.env`.
- Availability is computed; double-booking is prevented by `UNIQUE(room_id, night)` in `booking_nights`.
- Assumptions (tax, cancellation tiers, time zone) live only in `server/src/config.js`.
- Update the relevant `docs/*.md` whenever behaviour changes.

## 7. Do not

- Write a step's artifact yourself when an agent owns it; one step produces one artifact.
- Create a PR, push or merge unless the user asked.
- Mark a step complete on an agent's word alone, or edit tests to get green.
- Include secrets or personal data in briefs, commits or reports.
