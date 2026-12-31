# NX Agent Desktop 4 coverage

Compared against the supplied 1.0.68 screenshot, feature text and interface index, and the [RS product page](https://rameezscripts.com/rs-whatsapp.php). An interface entry in a reference build alone does not verify its live behaviour.

| Area | In NX | Remaining differences and prerequisites |
|---|---|---|
| Delivery modes | Simulation and session-confirmed Live, separate queue handling and local test history | Contacts and business settings remain shared. |
| Dashboard | Linked accounts, sent/read/receipt cards, chart, review queue, number health and campaigns | Health ring reports local acceptance ratio. No predictive account score. |
| Chats | Search, unread, pause, ownership, stage, reply timer, manual and test replies, media, handover | New incoming QR messages only. No historical WhatsApp archive or staff login service. |
| Numbers | Multiple QR slots, consent-based lookup, group selector, outbound text Cloud adapter | Needs a real test device or Meta credentials. Cloud inbox/webhooks and template manager remain absent. |
| Contacts | CSV/XLSX first worksheet, deduplication, lists, exclusions and export | Imports and conversations only. No phone address-book or group-member harvesting. |
| Campaigns | Names, deterministic wording choices, recurrence, attachments, spacing, batch approval | App must remain open. No account rotation, automated warm-up or background service. |
| Automation | Keyword priorities, menu canvas and chat state, wildcard, stage changes, follow-up drafts | Canvas uses text choices. No remote automation webhook service. |
| AI | Named agents, dashboard, OpenAI-compatible discovery and test, six API presets plus custom URL, context, media analysis, reviewed eight-page import | Requires provider compatibility and user credentials. One level of same-origin links. |
| Commerce | Product photos and edits, orders, bookings, leads, manual or AI-assisted extraction, status drafts, follow-ups, reports | AI suggestions require confirmation. Financial totals are local records. |
| Social | Meta post and comments adapter, local planner and status drafts | Requires appropriate tokens, object IDs and permissions. No automatic social scheduler or WhatsApp status publication. |
| Sheets | Manual append exports with an authorized token | No Google sign-in, refresh or automatic synchronization. |
| MCP | Local stdio reads and optional draft proposals | No autonomous MCP delivery or full remote control. |
| Data | SQLite, export, five local snapshots, safe restore | No encrypted vault, SaaS tenants, hosted VPS, vendor billing or updater service. |

## Validation

Run npm test from the repository root on Node 26. Tests exercise local state and mock network responses. Live accounts, packaged Windows builds, native dialogs, real credentials and pixel fidelity require separate validation. The repository does not contain session data, tokens, the commercial installer or its extracted code.
