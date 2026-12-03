# Codegeist 2026 — Devpost Submission Copy & 2m45s Demo Video Script

> **Track Recommendation**: Submit to **`Apps for Software Teams`** (or **`Apps for Business Teams`** if emphasizing JSM/RevOps `JSM-204` alongside Engineering `PROJ-412`) AND check all 4 Bonus Prizes:
> - [x] **Best Rovo Agents** (`rovo:agent` + 3 actions)
> - [x] **Best Atlassian MCP App** (`rovo:mcp` + `SKILL.md`)
> - [x] **Best Teamwork Graph Integration** (`requestTeamworkGraph` + granular `read:graph:*` scopes)
> - [x] **Best Marketplace Published App** (attach Marketplace listing / review ticket link)

---

## Part 1: Devpost Story Copy (Ready to Paste)

### Inspiration
Every engineering and product team has lived through the 40-comment Jira deadlock: Platform wants a microservice, Product wants Q1 launch velocity, and someone links a 4-month-old Confluence RFC as gospel truth. When you ask a generic AI assistant to summarize the thread, you get polite mush: *"Both sides have valid points."* We built **DecisionPrism** to do what a sharp Staff Engineer or Chief of Staff actually does—expose the **unspoken premises (`A ≠ B`)**, flag **stale specs via Teamwork Graph**, separate **verified ground truth from unverified blind spots**, and deliver a decisive, role-tailored ADR verdict.

### What It Does
- **Lives where decisions stall**: Renders an archival broadsheet UI inside **Jira Issue Panels**, **Jira Global Pages**, and **Confluence Content Bylines**, plus conversational access through **`@DecisionPrism` Rovo Agent** and **Atlassian MCP (`rovo:mcp`)**.
- **Step 01 · Role Context**: Switch between 3 stakeholder seats (e.g., Staff Engineer, PM, VP Eng) to highlight your highest-risk premise trap and tailor the final verdict + 5-minute verification checklist.
- **Step 02 · X-Ray Premise Dissection**: Separates each camp's surface claim from the hidden premise underneath (`Metric Shift`, `Stale Spec Drift`, `Hidden Ops Tax`, `Edge Extrapolation`), citing exact Jira comments, PRs, and Confluence pages.
- **Step 03 · Final Verdict, Fact Ledger & ADR Loop**: Presents one unambiguous verdict, a strict split between **Verified Ground Truth** and **Unverified Blind Spots**, one-click **Publish ADR back to Jira**, and **Zero-CDN Offline HTML Brief Export**.

### How We Built It
- **100% Atlassian Forge (`nodejs22.x`) + `@forge/llm` (Claude)**: Zero external API keys and zero third-party data egress—everything runs inside Atlassian's trust boundary.
- **Teamwork Graph + Jira/Confluence REST**: Calls `api.asUser().requestTeamworkGraph()` with granular `read:graph:*` scopes merged with Jira v3 and Confluence v2 APIs to compute artifact age gaps and detect `>60d` spec drift.
- **Rovo Agent + `rovo:mcp` + Open-Source `SKILL.md`**: Exposes `dissect-decision`, `scan-spec-drift`, and `publish-adr-summary` simultaneously to Rovo Chat and external MCP coding agents.
- **Editorial Custom UI**: React 19 + Vite + Tailwind v4 with semantic CSS variable theming (Warm Archival Paper × Optical Darkroom), zero external CDN fonts, full keyboard accessibility, and strict XSS-safe HTML export.

---

## Part 2: 2m45s English YouTube Demo Script (OBS Screen Recording)

> **Recording Tip**: Record at `1920×1080`, 100% real running app (NO slides!). Speak calmly at a crisp pace (or use clean English TTS voiceover). Upload to YouTube as **Public** or **Unlisted**.

| Time | On Screen (Live App Action) | Narration Script |
| :--- | :--- | :--- |
| **0:00 – 0:25** | Open a noisy Jira ticket (`PROJ-412`) with the **DecisionPrism** panel open. Point to the magazine cover headline & hairline Teamwork Graph ribbon (`5 linked artifacts · 3 clashes · 2 stale specs >60d`). | "Every team has a 40-comment Jira debate that goes in circles. Generic AI summaries just say 'both sides have valid points.' Meet **DecisionPrism**—a 100% Forge-native investigator powered by Teamwork Graph, Rovo, Atlassian MCP, and `@forge/llm` with zero external data egress." |
| **0:25 – 0:55** | Click through **Step 01 Role Cards** (`A: Staff Engineer` → `B: Product Manager` → `C: VP Engineering`). Watch the inverted black card highlight and note the trap tag updating. | "Decisions depend on which seat you sit in. In Step 1, you pick your real role—Staff Engineer, PM, or Exec Sponsor. DecisionPrism immediately re-weights which premise trap matters most to you and tailors your final recommendation." |
| **0:55 – 1:35** | Scroll to **Step 02 Premise Dissection**. Click through the 3 tabs (`01 Metric`, `02 Spec Drift`, `03 Ops Tax`). Hover over the hatched X-ray strip (`≠`), yellow highlighted unspoken premises, and `Stale Spec · 114 days old`. Open the right **Evidence Drawer** via `Sources (2)`. | "In Step 2, we strip away polite framing. Above the fold are surface claims; underneath the X-ray hatch are the unspoken premises—like optimizing a 6-month deploy calendar versus a 7-week Q1 launch. Better yet, Teamwork Graph caught that Confluence RFC-089 is 114 days old and assigns Kafka on-call to an SRE pod that was reallocated in October. Every claim traces right back to the linked ticket, RFC, or PR." |
| **1:35 – 2:10** | Scroll to **Step 03 Final Verdict & Fact Ledger**. Show the inverted dark verdict card, toggle **Dark Mode** briefly to show the luminous warm-paper climax card, click **Publish ADR to PROJ-412**, then click **Export Offline HTML Brief**. | "Step 3 gives one unambiguous verdict—not fence-sitting—paired with a strict split between verified ground truth and unverified blind spots with 5-minute checks. One click publishes a clean ADR back to Jira or exports a zero-CDN offline HTML brief for executive review." |
| **2:10 – 2:45** | Open **Dissect Context** modal (show live dissection of a fresh thread with 92-day stale RFC), then briefly show **`@DecisionPrism` Rovo Agent** & **`manifest.yml` (`rovo:mcp` + `SKILL.md`)** + Marketplace listing. | "Everything works identically from `@DecisionPrism` in Rovo Chat and via our `rovo:mcp` server with an open-source `SKILL.md` for IDE agents. Zero external API keys, 100% Runs on Atlassian, and submitted for Atlassian Marketplace. Build with context—decide with DecisionPrism." |
