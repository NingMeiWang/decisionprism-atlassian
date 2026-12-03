# Atlassian Marketplace Listing Kit — DecisionPrism for Atlassian

> **Target Codegeist Bonus Pool**: `Best Marketplace Published App` (6 winners × \$1,500).  
> Official Codegeist 2026 rules qualify apps **published or submitted for Marketplace review** before the Dec 22, 2026 (12:00 PM PST) deadline. Submit **at least 5 days early** (by Dec 17) so you have an active Marketplace Partner review ticket / live listing URL ready for Devpost!

---

## 1. Copy-Paste Listing Metadata

- **App Name**: `DecisionPrism — Premise & Spec-Drift Verifier`
- **Tagline (<= 140 chars)**: `Turn stalled Jira threads & stale Confluence RFCs into unspoken-premise clashes, spec-drift alerts, and role-tailored ADR verdicts.`
- **Pricing Model**: `Free` (Zero friction for fast Marketplace approval & instant judge install!)
- **Hosting / Trust**: **100% Atlassian Forge (`Runs on Atlassian` eligible)** — uses Atlassian-hosted `@forge/llm` with **zero external data egress** and zero external third-party API keys.
- **Categories**: `Project Management`, `IT & Service Management`, `Architecture & Documentation`, `AI & Automation`

## 2. Three Marketplace Highlights

1. **Expose Unspoken Premises (`A ≠ B`), Not Bland Summaries**: Replaces generic "both sides have points" AI recaps with a side-by-side X-ray dissection showing exact metric shifts, hidden operational taxes, and sharp comment pushbacks across Jira and Confluence.
2. **Catch Zombie Specs Before Writing Code**: Traverses Atlassian Teamwork Graph and linked Confluence specs to flag >60-day stale documents whose staffing, SLA, or API assumptions have silently drifted.
3. **One-Click ADR Loop Across UI, Rovo & MCP**: Tailors verdicts by stakeholder role (Staff Engineer / PM / Manager), publishes crisp ADR summaries back to Jira, exports zero-CDN offline HTML briefs, and exposes all 3 tools via `@DecisionPrism` Rovo Agent and `rovo:mcp`.

## 3. Privacy & Data Security Statement (Copy into Marketplace Form)

> **Privacy & Zero-Egress Guarantee**: DecisionPrism is built 100% on Atlassian Forge. All Jira issues, Confluence pages, and Teamwork Graph metadata are processed exclusively inside Atlassian's Forge runtime and Atlassian-hosted `@forge/llm`. DecisionPrism stores no customer data on external servers, makes zero outbound network calls to third-party endpoints, and loads zero external CDN scripts or fonts. Permissions are strictly scoped to the active user (`api.asUser()`).

## 4. Minimal Steps to Submit to Atlassian Marketplace (~15 Minutes)

1. Ensure your app is deployed to **production**:
   ```bash
   forge deploy -e production
   ```
2. Open the **Atlassian Developer Console** (`https://developer.atlassian.com/console/myapps/`) → select `DecisionPrism` → **Distribution** → enable **Sharing** (grab the **Installation Link** for Devpost judges!).
3. Register as an **Atlassian Marketplace Partner** (`https://marketplace.atlassian.com/manage/vendors`, free for individual developers) → **Create App** → choose **Forge app** → link your `DecisionPrism` app ID.
4. Paste the Tagline, Highlights, Privacy Policy URL (can point directly to your public GitHub `README.md#privacy` or Docs page), upload 3 screenshots from our local preview (`1440×900` Light Mode, Step 02 X-Ray Clash, Step 03 Inverted Verdict), and click **Submit for Review**.
5. Save the **Marketplace Listing URL / Review Ticket ID** and paste it into the `Best Marketplace Published App` field on Devpost!
