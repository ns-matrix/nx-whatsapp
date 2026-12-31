# NX Agent for Android

Run the shared React interface in a recent Android browser. Node.js runs locally in Termux. Use Termux home for installation because Android shared storage can prevent native tools from running. No Windows installer or root access is needed.

## Install once in Termux

```sh
pkg update && pkg install -y nodejs git
cd ~
git clone --branch feature/mobile-product-media https://github.com/ns-matrix/nx-whatsapp.git
cd nx-whatsapp
bash termux/start.sh
```

First launch installs the phone dependencies, builds the UI and runs a local test. The current Node package must include node:sqlite. If the check fails, upgrade Termux packages with `pkg upgrade` and check `node -e "require('node:sqlite')"`. If the build failed, rerun `bash termux/setup.sh` after fixing the reported error.

Keep Termux running. Open the full private link printed there on the same phone if your browser does not open. The server uses 127.0.0.1 and a new random access token on each launch. Keep the link private. Only one tab controls NX at a time. Use the layers button for the full menu.

## Run again

```sh
cd ~/nx-whatsapp && bash termux/start.sh
```

Press Ctrl+C in Termux to stop. For updates, stop the server first, then run

```sh
cd ~/nx-whatsapp && git pull --ff-only && bash termux/setup.sh && bash termux/start.sh
```

## Using the phone

- Start in Simulation. Try a test incoming chat. Settings controls Live delivery. Reloading the page clears Live approvals. If the tab stops polling for about 30 seconds, the server resets Live and the page reloads on reconnect. Save your edits before leaving the app.
- AI assistant supports OpenAI-compatible endpoints. Enter the base URL, model and key for your own provider. A localhost URL points to the phone. Provider requests can transmit data even in Simulation.
- QR linking needs the optional Baileys adapter. Check its installation with `cd ~/nx-whatsapp/termux && node -e "import('baileys')"`. If it fails, run `npm install --include=optional --foreground-scripts --verbose` to diagnose dependency problems. To scan on the same phone, mirror your screen to a trusted display and scan from WhatsApp Linked devices. Keep QR codes private. Cloud API supports outbound text only.
- The workspace, snapshots and pairing files live under `~/.nx-agent-phone`. They are separate from your PC and stored locally without additional encryption. Protect your device and back up before clearing Termux storage. Never share session files.
- Keep the browser and Termux active for scheduling, incoming messages and replies. Android can suspend either process. This is a foreground workspace with no guaranteed background delivery.

## Edit and verify knowledge

Open Knowledge and choose the number. Pick Only this number for private notes. Use ⋮ → Edit business notes or Edit reply instructions. Changes autosave while you type. Press Save knowledge and wait for the saved time before closing. If saving fails, keep the page open, copy your edits somewhere private and retry after fixing the connection or storage issue.

The NX Agent 1.1 test APK installs alongside 1.0 because they have different signing keys. Local simulation records stay in the original app. Connect Termux opens the existing phone server workspace. Update this repository and restart the server first. Use one active client at a time.
