# NX Agent · Windows and Android

**Android phone** — [Termux setup and troubleshooting](termux/README.md). Run `bash termux/start.sh` from the cloned project in Termux. The browser opens a private local workspace in Simulation. Phone and PC data are separate. The Electron instructions below apply to Windows.

An independent local project for the existing NX Agent workspace. No RS files, license keys or RS activation server are used. This package contains editable source and an update script. It is not a signed Windows installer.

## Running AI for multiple numbers

- In **Numbers → ⋮ → Edit details & logo**, choose an NX display name, phone label, internal description, logo, startup preference and AI agent. These local labels do not change WhatsApp. A chat-specific agent overrides the number default.
- In **AI assistant**, enter the provider URL, key and model. On Windows use **Save encrypted key on PC**, then **Test connection**. A missing key must be supplied by the account owner. A public model list alone does not verify chat access.
- **Numbers → ⋮ → Knowledge base** opens the selected number. Existing accounts retain shared knowledge. New additional numbers use **Only this number**. This separates websites, notes and default instructions and excludes shared products and keyword flows. Explicitly assigned agents take precedence over default instructions. Switching sources preserves chat history but excludes older messages from new AI prompts and clears pending automatic replies for that number. Import multiple sites by reviewing up to eight pages per read. Matching URLs update in place. Other sites stay. Use public HTTPS pages with readable HTML.
- Enter **Live** and select **Start Live auto-reply** in Settings. This checks the default model using a short test prompt and enables automatic delivery for new eligible chats in this session. Profile model overrides still need access. Each inbound conversation is identified by both account and chat address. Recent messages from other conversations are excluded. Unrelated campaign or follow-up tasks do not block an AI draft. Matching rules and manual replies take priority.
- For removal, return to **Simulation → Numbers → ⋮ → Remove number**. This attempts logout and removes local credentials and affected drafts. Chat history stays. Removing the default sender cancels unassigned numeric drafts and pauses campaigns. If remote logout cannot be confirmed, revoke that session on your phone. Removing the last account creates an empty slot.

## Drafts and Live auto-reply

Drafts prepare a response for you to review in the Outbox. **Start Live auto-reply** checks your model and asks for Live delivery if necessary. Once active, eligible new replies send without individual review. Start it again after each restart. The app must remain running and connected. Sending hours, limits and short processing delays still apply.

### Direct enquiries and follow-ups

1. Open Settings → Choose numbers. Select AI, expand Direct enquiries and check Answer incoming enquiries immediately. Previously enabled guided accounts inherit this setting. Set the business name and optional PDF. Numbers marked Review only stay manual.
2. Select Start Live auto-reply for this session. A first incoming question goes straight to the appropriate response. No START command is required. MENU shows text options. Customers can type 1 for products, 2 for services, or 3 for the saved brochure when available. The product list shows up to eight codes such as P1. A single matching product can include its attachment. HUMAN pauses automation and STOP opts out. No campaign consent is inferred.
3. The assistant uses the display name when available. Chats → Details shows recognised area, PIN, budget, occasion and interest. Explicit buying signals can advance New to Qualified. Callback requests create a staff reminder under Follow-ups and move open leads to Follow-up. Won stays manual. Review extracted details before acting on them.
4. Optionally enable the two-hour check-in on a number before starting. After a successful guided response to an eligible product or price enquiry, one follow-up is queued only for a qualified contact with recorded consent. New replies cancel it. Hours, daily limits, handover, the current Live session and a 24-hour expiry apply. Edit the message in Follow-ups. Keep NX open and connected.

### Received photos and voice notes

NX stores up to 500 download references locally for up to seven days, pruning on startup and cache access. These private references can contain media keys. They are separate from snapshots. Removing the linked number clears its references. Analysis still requires confirmation before sending media to the configured provider. Set the voice transcription model for voice notes. Previously missing references and expired WhatsApp downloads may require a resend.

## Standard Live replies without direct enquiries

1. Open **Chats → Details** for the specific linked chat. Record consent only after the person agrees. Imported phone numbers and linked chat IDs can be separate contacts. An opt-out blocks delivery. For human handover, respond manually or resume rules when appropriate.
2. In **Settings**, choose Live and set each number to AI, Rules only (shared accounts) or Review only. Click **Start Live auto-reply** to check chat access and enable the session. Review-only numbers require manual sending. Open **Hours, daily limits and default sender** for delivery times.
3. Test with a new message from an opted-in account. Only the latest incoming message within five minutes can trigger one automatic reply. Set a delay below five minutes and check sending hours and daily limits. Older drafts remain available for review. Manual messages, follow-ups, Cloud API sends and campaigns keep their own approval process.
4. Choose **Stop auto-reply** to revoke automatic chat approvals, including individual permissions. Campaign approvals are separate. Returning to Simulation or restarting resets Live and automatic approvals. A request already sent to WhatsApp can finish.

## Version 4.1 · delivery and AI

**AI assistant → OpenAI compatible** accepts a custom provider. Enter an HTTPS API root including its version prefix, or a loopback URL such as http://127.0.0.1:11434/v1. Pasting a full /chat/completions URL works too. A bare host defaults to /v1. Keys are optional for local servers. Typed keys are session-only. Windows users can select **Save encrypted key on PC** to store a key for the current API root using Electron safeStorage. Use **Forget key for this URL** to delete it. Saved keys are outside workspace snapshots. Termux requires a session key for authenticated providers.

On startup NX checks WhatsApp status and fetches the model list for local or saved-key endpoints, including in Simulation. This sends no chat content. Model discovery does not verify Chat Completions access. Use **Test connection** to check the model and key. HTTP 401 pauses automatic AI drafts. Correct the provider URL or key, test, enable drafts again and use **Retry draft** in Chats for the missed conversation. Retry fills the composer for review. In Numbers, enable **Reconnect on startup** for each linked account if wanted. Disconnect disables that preference. Startup stays in Simulation.

 Fetch models queries GET /models. For providers without discovery, enter a model ID directly. Test connection calls POST /chat/completions with a short prompt and no chat data. Provider billing can apply.

**Sidebar → Delivery mode** or **Settings → Delivery controls** switches modes. Simulation is the default. It prevents WhatsApp delivery and Meta publication. Simulate reply writes to local history. Outbox can process an individual test draft or all simulation drafts locally. Neither updates delivery receipts. Existing live campaigns wait for Live mode. Pre-4.1 untagged jobs and drafts are treated as paused live work in Simulation. Review them before approving delivery. Simulation and Live share contact data and business settings. Use dummy contacts when testing opt-outs or pipeline changes.

This is a delivery switch, not a network firewall. Incoming chats, model discovery, AI, manual exports and explicit integration requests can still use the network. Switches clear unsaved chat drafts, automatic AI drafting and sending approvals. Previously dispatched requests can finish. The native Live confirmation applies to the current session only. Simulation drafts cannot be delivered. Saving a test campaign in Live requires confirmation to create a separate copy. No campaign sends without an additional delivery approval.

## Version 4

The desktop app opens in Simulation mode. No vendor code or trial system is required. Its layouts and workflows are independently implemented. Review [current coverage](FEATURES.md) before using real accounts.

- **Chats** includes unread and AI-paused filters, message previews, attachments, a draft countdown and staff handover. Select Details to record consent, change the stage, assign staff or choose an AI agent. Use Test incoming to exercise workflows locally.
- **Flows** → New menu starts a sample tree. Move cards by dragging them. Select a card to add choices, specify their destination, or mark it for handover. The first card is the entry. Test the choices and enable the menu. Enter the trigger in a chat, then a choice on the next turn. An unmatched reply repeats the current question unless you supply a wildcard choice consisting of an asterisk.
- **AI agents** hold named instructions and model overrides. AI dashboard shows draft activity. Use AI assistant for provider presets and connection tests. Automatic AI drafting shares conversation context with the chosen provider when enabled. Knowledge can read up to eight pages per import. Inspect the imported text.
- **Settings** saves up to five local snapshots. Close linked connections, stop automatic drafting and return to Simulation mode before restoring. A restore clears the review queue and contact consents, pauses campaigns and retains opt-outs. Snapshot history lives in the same database. Keep independent offline backups.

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

    node "%USERPROFILE%\Downloads\NX-Agent-4\install.cjs" && npm start

For a separate clean source build, use Node 26 as in the existing setup. In the extracted folder run npm install, npm --prefix frontend install, npm test and npm start. Only use one copy at a time since the same application name may use the same userData. npm run build is provided for electron-builder but building and signing a Windows EXE have not been verified. Do not publish without checking dependencies, secrets and the packaged app.

## Data

The first run copies nx.desktop.2 from the previous local file origin if available and the SQLite workspace is empty. The first four-page demo used a different key. The existing localStorage copy is not deleted. Workspace state is a JSON snapshot in nx-workspace.sqlite. A separate dispatch table guards against duplicate attempts, including after restart. Large photo libraries and long histories increase snapshot costs. This is a single-user application.

Back up the whole Electron userData folder with NX closed before moving machines. Normally this is %APPDATA%\nx-agent-desktop. The sessions, workspace database, local exports and chat attachments are private and not app-encrypted. Keep the device and backups protected. JSON export excludes the dispatch ledger and linked credentials. For source rollback close the app and copy the timestamped backup over the project. The prior app uses its earlier localStorage data. New changes in SQLite do not automatically sync back.

## Quick protected test

1. Contacts → add a fictional contact. Use a test identity, not a real customer's phone. CSV and standard .xlsx first sheet accept name and international digits in A and B. Store long numbers as text. Duplicates are ignored. Incoming QR contacts are also saved. Their WhatsApp identifiers can differ from manually entered numbers.
2. Auto-reply → create a quote keyword with Hello {name}. Chats → enter quote → Test incoming. Check the countdown and Outbox. No message is sent on expiry. Human handover stops new automatic drafts. STOP removes queued drafts for the normalized address and clears consent. Privacy IDs cannot always be matched to a separate phone number.
3. Products → add a price and optional image under 1.5 MB. Test the product name in a chat. Flows also supports simple priority rules below the branching canvas.
4. Add a test order, booking or lead. Status changes prepare a draft. Delivered also queues a review request after 24 hours. A price reminder is cancelled by a new incoming message. Reports count delivered order value by creation date, not bank payments.
5. For an opted-in test account only, record consent in Chats. Assign a list or stage. Campaigns → select the audience, type Hi {name}, optionally attach an image, select a time and save. Due campaigns queue once when NX is open. Missed repetitions collapse into one review queue entry per address, then move to the next local occurrence. A draft with no time stays unscheduled. Pausing a campaign blocks delivery of its pending tasks. Review individual queue entries. A campaign saved with zero eligible contacts does not create recipients later until rescheduled.
6. npm test in the extracted package runs isolated Node tests using mock providers and temporary SQLite data. It never contacts a live service.

## Live features and boundaries

- Only enable live review when ready. Settings → Live uses a native confirmation. Individual approval is the default. Optional one-hour batch and chat permissions are described below. The mode resets on restart. Consent must be recorded, the recipient cannot be blocked, the task must be due and the send must be within the configured local hours. Default limits are 20 attempts daily, five seconds between attempts and a pause after three unconfirmed attempts by the same sender that day. These are operator controls, not a guarantee against account restrictions. A failed or ambiguous dispatch after reservation consumes the draft ID. Check the phone before drafting again. The app never silently retries.
- QR uses Baileys, an unofficial connection. New direct texts and basic photo/voice indicators only. No full history synchronization. Inbound address determines the reply sender. Imported contacts use the selected sender. Group sender loads joined groups for manual review. It does not harvest participants. Single number lookup is available on consenting numeric contacts. Dashboard receipts come from the QR engine where available. Cloud sends do not have webhook receipts.
- Numbers also takes an official Cloud API phone number ID, supported Graph version and user-supplied token for the current session. Use Review Cloud send on a plain numeric text draft in an eligible service conversation. No template manager or inbound webhook. Group, status and media publishing are not supported by the Cloud adapter.
- AI assistant accepts an OpenAI-compatible base URL ending in /v1, model ID and optional session key. Local Ollama requires a running model. Compatible providers only. Knowledge imports a saved HTML or text file, or up to eight public pages. Review imported content. AI calls can share up to ten messages, business information and product prices. Enable automatic drafts only with permission. They are for new direct messages. Separately authorized chat permissions can deliver them automatically. AI record extraction always asks for confirmation. Recent photo/voice analysis needs compatible vision or OGG transcription support. NX keeps up to 500 references for seven days and limits each download to 8 MB. No playback or archival library.
- Settings → Google Sheets appends selected rows using an authorized OAuth access token. It does not provide Google login, refresh or background synchronization. The target is the first worksheet. Use a dedicated test spreadsheet.
- Facebook & Instagram and Comments take a supported Graph API version, matching object ID and authorized token. Facebook text posts, Instagram single public HTTPS images, first-page comment retrieval and replies are implemented. Media processing or expired permissions may cause failure. Verify in Meta before retrying. Content planner and WhatsApp Status are local drafts with manual publishing. No external scheduled posting.
- MCP is disabled by default. Enable read access in Settings and copy the configuration to an authorized local stdio client with Node installed. MCP uses the current Windows account's file permissions and no network listener. A client may transmit retrieved content to a third party. Settings can optionally allow draft_reply proposals. They appear separately in Outbox for human review. No direct MCP send or separate token-based roles.
- Missing compared with the full commercial service are always-on unattended operation, automated number rotation or warm-up, phone/group scraping, scheduled website refresh, multi-user SaaS, VPS hosting, vendor billing and updates. External connectors require provider permission and have not been exercised against live accounts.

## Optional delivery permissions

Simulation is restored on reload. Live mode requires a native confirmation. Use only with consenting recipients. Revoke access by returning to Simulation mode.

- In a direct QR chat, approve automatic replies for the next hour. Only new incoming events are eligible. This is capped at 10 replies per approval. Automation is not armed for simulated messages, old drafts or groups. Pause AI, cancel the draft, or stop the permission to intervene. Use a test number first.
- In Outbox, inspect every campaign recipient and message. Batch approval lasts one hour and applies to the exact queued drafts at approval time. Updated tasks and new repetitions need new approval. Pausing blocks sends while paused. Revoke all permissions before changing a live sender or restarting a campaign. Delivery requires NX to remain open. There are no silent retries after a failed attempt.
- Campaigns and manual chats accept a single JPG, PNG, WebP, MP4, PDF or text attachment up to 5 MB over QR. Images for the product catalog have a 1.5 MB limit. Keep batches small, since attachments are stored with each draft.
- Automated follow-ups are review drafts. They never qualify for automatic chat approval.

## Code map

- frontend/src/App.tsx handles screens, state and interactive controls.
- frontend/src/business.ts handles scheduling, matching, audience selection and STOP.
- frontend/src/workbook.ts reads .xlsx contacts.
- electron/main.cjs controls linked devices, confirmations and the approved delivery path.
- electron/store.cjs stores the SQLite workspace and reserves sends.
- electron/connectors.cjs holds the Google and Meta requests.
- electron/mcp.cjs serves the optional local read and proposal tools.
- electron/preload.cjs exposes desktop operations. Never paste customer tokens into source files or screenshots.

## Product attachments

In **Products**, enter a name, price and audience. Add one image (JPEG, PNG or WebP), MP4 or PDF up to 5 MB. Existing photos stay in the shared catalog. A number-specific product overrides a shared product with the same name. Private numbers only use their assigned products.

- **Manual** — Open Chats → Details and select the product. Check the attachment and price in the Outbox. Simulation never delivers a real message.
- **Automatic** — Ask for a single named product, for example “Can I see the Classic Hamper?” Direct enquiries also accept numbered selections. NX matches catalog names locally. It does not infer an attachment from a vague description or send arbitrary files suggested by a model. Existing automation limits and opt-outs still apply.
- **Delivery** — Linked WhatsApp accounts support product attachments. Cloud delivery remains text only. A changed or removed product can invalidate a pending reply. Cancel that draft and choose the product again.

### UI regression checks

Run npm test for the mocked delivery checks. To exercise the phone interface with isolated data, run node termux/build.cjs after installing the phone dependencies, then run python test-mobile.py with Python Playwright and Chromium installed. Set CHROME to your local Chromium executable if needed. The test intercepts browser requests, injects synthetic contacts and products in memory and never connects to WhatsApp.

## Campaign progress and contact labels

- In Contacts, select people, enter a label such as Family and choose Add label. A person can have multiple labels. To remove one, select those people, enter the existing label and choose Remove label. Labels do not grant consent.
- Choose Campaigns → Audience → Label · Family. Expand Preview to search, exclude or restore individual recipients before saving. Eligibility is checked when the campaign queues. Label changes do not modify a batch that is already queued.
- On the Dashboard or in Saved campaigns, expand Manage remaining to remove someone from this campaign and its future runs. Their contact and messages stay intact. Archive in Contacts instead to hide a contact and drop their pending campaign drafts across both modes. Restoring does not recreate those drafts. Archiving leaves ordinary chat automation unchanged. Use STOP or handover controls separately.
- The percentage is accepted sends (or simulations) divided by completed plus remaining drafts. Removed recipients are separate. Failures stay in the remaining count until resolved or cancelled. Delivery and read counts depend on WhatsApp receipts. Repeating campaigns accumulate across runs. Legacy campaigns start tracking from the remaining queue because older messages lack a campaign ID. Copy as draft creates a new unscheduled campaign without resetting the old one.

### Android test app

Download NX-Agent-Android from the successful Android test APK run in GitHub Actions. Extract NX-Agent.apk and install on Android 8+ with an updated Android System WebView. Each CI build uses a new test signing key. Installing a different build may require uninstalling the previous test app and losing its local simulation data. Use test records only.

The app starts in a separate offline simulation. For the connected workspace, run these commands inside your existing Termux checkout.

```sh
cd ~/nx-whatsapp
git fetch origin
git switch feature/mobile-product-media
git pull --ff-only origin feature/mobile-product-media
bash termux/start.sh
```

Tap Connect Termux in NX Agent and paste the complete private local URL printed by the server. Keep that link secret. Use only one tab or app at a time. Keep Termux running and NX open. Switching workspaces does not transfer local simulation data or sync with the PC. Stop Live before leaving. Background operation is not guaranteed.

### Campaign audiences

Choose All eligible contacts, Selected contacts, By label, a pipeline stage or an imported list. Select matching adds all current search results. Selecting multiple labels includes anyone matching at least one. Check Preview before scheduling. Exclude affects only this campaign. Delete campaign cancels its pending messages and repeats. Contacts → Delete removes the directory record and queued drafts in both modes, retaining history and opt-outs. Archive is reversible.

### Karma Fire and G-store menus

In Automation → Flows, open a business card to create its paused template. Choose the matching number and try the test conversation before enabling it. Preview buttons simulate text replies. On WhatsApp the customer types a digit. Live sending still requires consent, an active number and the usual permissions. Existing private knowledge can stay enabled.

- KARMA → 1 → 3 → Andheri, office, 500 sq ft. This records a sprinkler enquiry. The other branches cover maintenance, site visits, brochures and handover.
- GIFTS → 1 → 1 → Birthday, ₹1500, 400050, 15 January. This records the gift request. Other branches cover hampers, delivery enquiries, order references, the shop and handover.
- A star on an answer step accepts a text reply. The template appends the answer to contact notes, moves New to Qualified and pauses automation for staff. PIN validation checks format only. Staff verify availability and order status.
- The brochure option uses the selected number’s brochure if configured. Check that file before enabling a flow. A menu expires after 30 minutes of inactivity. HUMAN requests handover. STOP opts out. Pausing clears the menu’s pending replies and active steps.

### In-app client guide

Open **Guide** for a tip about the current screen, setup shortcuts and searchable examples. In **Chats → Details → Client checklist**, expand each step to track the selected contact. Clear ticks manually for a new job. Copies go to the clipboard for editing. Ticks use the existing workspace save path and do not send reminders, generate approval links, or change invoices. Use your existing review and billing tools for those actions.

The six steps adapt [Business Kaka’s reel](https://www.instagram.com/reel/DhnYYdiyLxW/) for a service or retail team. Revision allowances are examples only.
