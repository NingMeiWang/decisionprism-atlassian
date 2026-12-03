---
name: decisionprism-atlassian-mcp
description: Connect external AI coding & executive agents to DecisionPrism's Atlassian Forge MCP server (`rovo:mcp`) to dissect Jira/Confluence decision debates, detect stale specs (>60d), and publish concise ADR verdicts.
---

# DecisionPrism Atlassian MCP Skill

Use this skill whenever a user asks to evaluate an architectural RFC, resolve a stalled Jira comment debate, audit spec drift between Confluence and Jira, or draft an Architecture Decision Record (ADR) grounded in Atlassian Teamwork Graph context.

## Available MCP Tools (Exposed via Forge `rovo:mcp`)

1. **`dissect-decision`** (`GET`)
   - **Inputs**: `issueKey` (e.g. `PROJ-412`), `pageId` (optional Confluence page ID), `focusRole` (e.g. `Staff Engineer`, `Product Manager`, `VP Engineering`).
   - **Returns**: Structured Premise-Split Verdict including `mismatchFormula` (`A != B`), unspoken premises for both camps, verified truths, unverified blind spots with 5-minute verification checks, and ready-to-post `adrMarkdown`.
2. **`scan-spec-drift`** (`GET`)
   - **Inputs**: `issueKey` or `pageId`, `staleThresholdDays` (default `60`).
   - **Returns**: List of linked Jira, Confluence, and Teamwork Graph artifacts with age gaps and high/medium stale-spec drift alerts.
3. **`publish-adr-summary`** (`CREATE`)
   - **Inputs**: `issueKey` (required), `roleLabel`, `verdictSummary`, `blindSpots` (semicolon-separated checklist).
   - **Behavior**: Posts a clean Atlassian Document Format (ADF) ADR summary back as a comment on the target Jira issue.

## Operating Protocol

1. Always call `dissect-decision` first instead of giving generic "both sides have pros and cons" advice.
2. Call `scan-spec-drift` whenever an RFC or Confluence policy is cited as justification in a Jira thread.
3. Surface the **Mismatch Formula (`X ≠ Y`)** and **Unverified Blind Spots** explicitly before recommending an action.
4. Only invoke `publish-adr-summary` after the human confirms they want the verdict posted back to Jira.
