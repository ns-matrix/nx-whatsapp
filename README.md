# NX Agent Desktop 3 · Windows

An independent local project for the existing NX Agent workspace. No RS files, license keys or RS activation server are used. This package contains editable source and an update script. It is not a signed Windows installer.

## Start from GitHub

Use Windows CMD and Node.js 26. This starts a development copy on the same Windows account. Close other NX windows first. For an existing project, follow the upgrade section below instead.

```cmd
git clone https://github.com/ns-matrix/nx-whatsapp.git
cd nx-whatsapp
npm install
npm --prefix frontend install
npm test
npm start
```

You can also download the repository ZIP from Code, extract it and open CMD in the folder containing package.json. Start with npm install in that case.

## Update the existing project

1. Use Settings → Export workspace JSON in the older NX version, then close NX and the running terminal. Keep this export private. Do not delete your existing project or its node_modules.
2. Extract the entire ZIP into a separate folder. Open Update-NX.cmd on your own PC. The default destination is %USERPROFILE%\Downloads\NX-Agent-Desktop. No administrator elevation is needed.
3. The update runs local tests and backs up replaced source and manifests under backups. It validates the Vite build and rolls back replaced files on validation failure. On success it calls npm start. A later runtime failure does not roll back a successful build.
4. Read the safety screen, tick the box and continue. Start in Settings. The new Outbox and business pages are lower down the scrollable menu. Search with /.
5. In Numbers, reconnect the same sender slot first. Existing login files stay in the same userData directory for the same Electron app name. If the phone has revoked the session you must relink. To revoke a session use WhatsApp on the phone. Disconnect only pauses the socket.

Custom destination, from CMD in the existing project, with the path adjusted:

    node "%USERPROFILE%\Downloads\NX-Agent-3\install.cjs" && npm start

For a separate clean source build, use Node 26 as in the existing setup. In the extracted folder run npm install, npm --prefix frontend install, npm test and npm start. Only use one copy at a time since the same application name may use the same userData. npm run build is provided for electron-builder but building and signing a Windows EXE have not been verified. Do not publish without checking dependencies, secrets and the packaged app.

## Data

The first run copies nx.desktop.2 from the previous local file origin if available and the SQLite workspace is empty. The first four-page demo used a different key. The existing localStorage copy is not deleted. Workspace state is a JSON snapshot in nx-workspace.sqlite. A separate dispatch table guards against duplicate attempts, including after restart. Large photo libraries and long histories increase snapshot costs. This is a single-user application.

Back up the whole Electron userData folder with NX closed before moving machines. Normally this is %APPDATA%\nx-agent-desktop. The sessions, workspace database, local exports and chat attachments are private and not app-encrypted. Keep the device and backups protected. JSON export excludes the dispatch ledger and linked credentials. For source rollback close the app and copy the timestamped backup over the project. The prior app uses its earlier localStorage data. New changes in SQLite do not automatically sync back.

## Quick protected test

1. Contacts → add a fictional contact. Use a test identity, not a real customer's phone. CSV and standard .xlsx first sheet accept name and international digits in A and B. Store long numbers as text. Duplicates are ignored. Incoming QR contacts are also saved. Their WhatsApp identifiers can differ from manually entered numbers.
2. Auto-reply → create a quote keyword with Hello {name}. Chats → enter quote → Test incoming. Check the countdown and Outbox. No message is sent on expiry. Human handover stops new automatic drafts. STOP removes queued drafts for the normalized address and clears consent. Privacy IDs cannot always be matched to a separate phone number.
3. Products → add a price and optional image under 1.5 MB. Test the product name in a chat. Flows → drag trigger rows into priority order and test the match. These are single-condition flows with stage changes or handover, not a branching node canvas.
4. Add a test order, booking or lead. Status changes prepare a draft. Delivered also queues a review request after 24 hours. A price reminder is cancelled by a new incoming message. Reports count delivered order value by creation date, not bank payments.
5. For an opted-in test account only, record consent in Chats. Assign a list or stage. Campaigns → select the audience, type Hi {name}, optionally attach an image, select a time and save. Due campaigns queue once when NX is open. Missed repetitions collapse into one review queue entry per address, then move to the next local occurrence. A draft with no time stays unscheduled. Pausing a campaign blocks delivery of its pending tasks. Review individual queue entries. A campaign saved with zero eligible contacts does not create recipients later until rescheduled.
6. npm test in the extracted package runs isolated Node tests using mock providers and temporary SQLite data. It never contacts a live service.

## Live features and boundaries

- Only enable live review when ready. Settings → Enable live review uses a native confirmation. Each real WhatsApp send needs separate approval. The mode resets on restart. Consent must be recorded, the recipient cannot be blocked, the task must be due and the send must be within the configured local hours. Default limits are 20 attempts daily, five seconds between attempts and a pause after three unconfirmed attempts by the same sender that day. These are operator controls, not a guarantee against account restrictions. A failed or ambiguous request consumes the draft ID. Check the phone before drafting again. The app never silently retries.
- QR uses Baileys, an unofficial connection. New direct texts and basic photo/voice indicators only. No full history synchronization. Inbound address determines the reply sender. Imported contacts use the selected sender. Group sender loads joined groups for manual review. It does not harvest participants. Single number lookup is available on consenting numeric contacts. Dashboard receipts come from the QR engine where available. Cloud sends do not have webhook receipts.
- Numbers also takes an official Cloud API phone number ID, supported Graph version and user-supplied token for the current session. Use Review Cloud send on a plain numeric text draft in an eligible service conversation. No template manager or inbound webhook. Group, status and media publishing are not supported by the Cloud adapter.
- AI assistant accepts an OpenAI-compatible base URL ending in /v1, model ID and optional session key. Local Ollama requires a running model. Compatible providers only. Knowledge imports a saved HTML or text file, not remote crawling. Review imported content. AI calls can share up to ten messages, business information and product prices. Enable automatic drafts only with permission. They are for new direct messages, never auto-delivered. AI record extraction always asks for confirmation. Recent photo/voice analysis needs compatible vision or OGG transcription support. The last 40 inbound media references stay in memory and downloads are limited to 8 MB. No playback or archival library.
- Settings → Google Sheets appends selected rows using an authorized OAuth access token. It does not provide Google login, refresh or background synchronization. The target is the first worksheet. Use a dedicated test spreadsheet.
- Facebook & Instagram and Comments take a supported Graph API version, matching object ID and authorized token. Facebook text posts, Instagram single public HTTPS images, first-page comment retrieval and replies are implemented. Media processing or expired permissions may cause failure. Verify in Meta before retrying. Content planner and WhatsApp Status are local drafts with manual publishing. No external scheduled posting.
- MCP is disabled by default. Enable read access in Settings and copy the configuration to an authorized local stdio client with Node installed. MCP uses the current Windows account's file permissions and no network listener. A client may transmit retrieved content to a third party. No remote API, agent write commands or separate token-based roles.
- Missing compared with the full commercial service are unattended sending, automated number rotation or warm-up, general video/document campaigns, phone/group scraping, fully visual branch graphs, website sync, multi-user SaaS, VPS hosting, vendor billing and updates. External connectors require provider permission and have not been exercised against live accounts.

## Code map

- frontend/src/App.tsx handles screens, state and interactive controls.
- frontend/src/business.ts handles scheduling, matching, audience selection and STOP.
- frontend/src/workbook.ts reads .xlsx contacts.
- electron/main.cjs controls linked devices, confirmations and the approved delivery path.
- electron/store.cjs stores the SQLite workspace and reserves sends.
- electron/connectors.cjs holds the Google and Meta requests.
- electron/mcp.cjs serves the optional local read-only tools.
- electron/preload.cjs exposes desktop operations. Never paste customer tokens into source files or screenshots.
