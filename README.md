# DecisionPrism for Atlassian

> **Stop reading 40-comment Jira threads & 100-day-old Confluence RFCs — surface the unspoken premises, stale spec drift, and role-tailored ADR verdict in 30 seconds.**

Built for **Codegeist 2026: Build with Context. Ship with Confidence** on **Atlassian Forge** (`nodejs22.x`), combining **Teamwork Graph**, **Rovo Agent**, **Atlassian MCP (`rovo:mcp`)**, and **Atlassian-hosted `@forge/llm`** (zero external API keys, zero data egress).

---

## Why Teams Need DecisionPrism

High-stakes engineering and product decisions stall across Jira comments, Confluence RFCs, and Bitbucket PRs for two reasons:
1. **Teams argue from unspoken, mismatched premises**: Platform optimizes 12-month deploy autonomy while Product protects a 7-week Q1 launch; Security cites an 83-day-old policy written before AI gates existed.
2. **Generic AI summaries stay uselessly neutral**: Standard "both sides have valid points" summaries hide the real tradeoff formula (`A ≠ B`) and fail to flag stale specs lurking in linked Confluence pages.

**DecisionPrism** turns noisy cross-product Atlassian context into a **three-step editorial verdict**:
- **Step 01 · Role Context**: Switch between three real stakeholder seats (`A / B / C`) to immediately highlight the #1 premise trap for your role and tailor the recommendation.
- **Step 02 · Surface Claims vs. Unspoken Premises**: A dual-layer spine (`vs` solid layer over X-ray hatched `≠` subtext layer) exposing 4 root clash patterns (`Metric Shift`, `Stale Spec Drift`, `Hidden Ops Tax`, `Edge Extrapolation`), anchored to real Teamwork Graph artifacts.
- **Step 03 · Final Verdict & Fact Ledger**: One clear, actionable bottom-line verdict paired with a strict split between **Verified Ground Truth** and **Unverified Blind Spots** (with 5-minute verification checks), plus one-click **Publish ADR back to Jira** and **Zero-CDN Standalone HTML Brief Export**.

---

## Codegeist 2026 Architecture (One App, Five Integrations)

| Capability | Forge Module / API | Role in DecisionPrism |
| :--- | :--- | :--- |
| **Native Jira & Confluence UI** | `jira:issuePanel`, `jira:globalPage`, `confluence:contentBylineItem` | Editorial Warm Archival Paper Custom UI with zero external CDN dependencies |
| **Rovo Agent** | `rovo:agent` (`@DecisionPrism Investigator`) | Conversational investigator wired to 3 typed Forge actions |
| **Atlassian MCP App** | `rovo:mcp` (`decisionprism-mcp`) + `SKILL.md` | Exposes `dissect-decision`, `scan-spec-drift`, and `publish-adr-summary` to Rovo Studio & third-party AI agents |
| **Teamwork Graph** | `api.asUser().requestTeamworkGraph()` + granular `read:graph:*` scopes | Pulls linked Jira tickets, Confluence RFCs, and organizational context to detect `>60d` spec drift |
| **Runs on Atlassian LLM** | `modules.llm` (`@forge/llm`, Claude) | 100% hosted inside Atlassian's trust boundary — zero third-party API keys or data egress |

---

## Quickstart (Local Preview & Atlassian Forge Deploy)

### 1. Local Install, Verification & Interactive Preview
```bash
npm install
npm --prefix static/prism-ui install
npm run verify:all
npm run dev:ui
```
Open `http://localhost:5175` to inspect the full editorial workbench, 3 flagship enterprise dossiers (`PROJ-412`, `JSM-204`, `SEC-118`), live custom context analyzer, darkroom theme, and offline HTML brief export.

### 2. Deploy to Your Atlassian Cloud Developer Site
```bash
npm install -g @forge/cli
forge login
forge register
npm run build
forge deploy
forge install --product jira
forge install --product confluence
```

### 3. Using the MCP Skill
Attach [SKILL.md](./SKILL.md) to any MCP-compatible coding or executive agent connected to your site's Atlassian MCP server to invoke `dissect-decision`, `scan-spec-drift`, and `publish-adr-summary` directly from your IDE or terminal.

---

## Documentation
- [Atlassian Marketplace Submission Kit](docs/MARKETPLACE_LISTING_KIT.md)
- [Devpost Copy & 2m45s Demo Video Script](docs/DEVPOST_AND_VIDEO_SCRIPT.md)
