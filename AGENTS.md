# Agent Operational Guidelines & Rules (`AGENTS.md`)

This document defines the operational rules, safety boundaries, and tool governance protocols for AI agents operating within the **OpenedTrade** workspace, specifically regarding the integration and execution of external tools via the **Composio Model Context Protocol (MCP)** server.

---

## 1. Targeted Tool Discovery

- **Scoped Queries Only:** Always use Composio's Tool Router discovery (`COMPOSIO_SEARCH_TOOLS`) with normalized, scoped use cases that target specifically required toolkits.
- **Prohibit Broad Searching:** Do not trigger broad, unconstrained searches across all 500+ integrations. Always specify the targeted application slug in the search query (e.g., `"fetch Vercel deployments"` or `"get YouTube channel analytics"`) along with relevant known key-value fields.
- **Schema Caching:** Once schemas are retrieved via `COMPOSIO_GET_TOOL_SCHEMAS`, reuse the parameter definitions rather than repeatedly polling discovery actions.

---

## 2. Allowed Toolkits & Integration Scoping

Operate strictly within the toolkits configured and authorized for the **OpenedTrade** ecosystem. Do not invoke unrelated third-party integrations unless explicitly instructed by the user in a prompt.

### Primary Project Toolkits:
- **`vercel` / `vercel_mcp`**: Deployments, production aliases, environment variables, build status, and domain management for OpenedTrade microservices (`seller-server`, `buyer-server`, `delivery-server`, `admin-server`).
- **`youtube`**: Channel metadata, video scheduling, descriptions, and updates for the official OpenedTrade YouTube channel (`@openedtrade`).
- **`twitter`**: Public announcements, platform launch updates, and community communications (`@Openedtradein`).
- **`instagram`**: Visual assets, feature spotlights, and merchant/customer engagement posts (`@openedtrade`).
- **`facebook`**: Official page management, community posts, and merchant outreach (**OpenedTrade / Pawan Kumar**).
- **`github`**: Repository tracking, pull request automation, and issue triage for the OpenedTrade source code repositories.

---

## 3. Human-in-the-Loop Confirmation Before Writes

To prevent unintended modifications, data loss, or accidental public communications:

- **Mandatory Approval:** Prior to executing any external write, update, delete, publishing, or message-sending action via Composio tools, the agent **MUST stop and request explicit user confirmation**.
- **Confirmation Specification Format:** Present a structured summary containing:
  - **Action / Tool:** The specific tool slug to be invoked (e.g., `VERCEL_CREATE_DEPLOYMENT`, `TWITTER_CREATETWEET`).
  - **Target Resource:** The account, repository, channel, or resource identifier being modified.
  - **Parameters / Payload:** A concise, human-readable summary of the payload or message content.
- **Strict Execution Block:** Proceed with tool execution **only** after receiving positive user confirmation.

---

## 4. Token Hygiene & Payload Optimization

- **No Raw Unpaginated Dumps:** Never output large, unpaginated JSON objects or verbose raw API payloads directly into the conversation context.
- **Structured Filtering:** Parse and extract only the fields necessary for the ongoing task (e.g., status, IDs, essential metadata, URLs).
- **Workflow Chaining:** When chaining multiple actions (e.g., reading from YouTube/Vercel and updating Twitter), pass minimal required parameters between steps rather than forwarding entire API responses.
- **Pagination Control:** When paginated results are needed, retrieve records in controlled batches and summarize the results cleanly.

---

## 5. Security & Access Boundaries

- **Never Expose Secrets:** Do not echo, log, or leak API keys, consumer secrets, bearer tokens, or sensitive credentials in logs or chat responses.
- **Active Connection Verification:** Before executing actions on any toolkit, verify that an active, authorized connection exists. If a connection is required, guide the user through the standard authorization link flow.
