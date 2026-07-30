# Environment Check (test-repository)

This repository is **not** the product application.

It exists so a buyer can prepare their machine **before** receiving the real source code. It installs the **same dependency stack** (Expo SDK 54 / React Native 0.81) and shows a dashboard of green / red checks.

If this project installs and the dashboard is green, your environment is ready for the real repository after purchase.

---

## What this contains

- Same `package.json` dependencies / versions as the production app stack
- Same Expo / Metro / Babel / TypeScript / EAS tooling config (sanitized)
- `patch-package` patches required by those dependencies
- A single **Environment Check** screen (no product features, no designs, no assets from the real app)

## What this does **not** contain

- No product source code, systems, screens, or business logic
- No real branding assets
- No secrets, `.env`, Firebase config, or API keys
- No git history from the product repository

---

## Prerequisites

### Required on macOS (recommended)

1. **Node.js 20+** (LTS) — https://nodejs.org  
2. **Xcode** (latest stable) from the App Store  
   - Open Xcode once, accept license  
   - Xcode → Settings → Platforms → install an **iOS Simulator** runtime  
3. **CocoaPods** — `sudo gem install cocoapods` (or via Homebrew)  
4. **Android Studio**  
   - Install Android SDK + Platform Tools  
   - Create at least one **AVD** (emulator)  
   - Set `ANDROID_HOME` (or `ANDROID_SDK_ROOT`)  
5. **Watchman** (recommended) — `brew install watchman`

### Optional

- Expo account (only needed later for EAS builds of the real app)

---

## Setup

```bash
git clone https://github.com/andycano05/test-repository.git
cd test-repository
npm install
npm run check:env
npm start
```

`npm start` runs Expo in **Expo Go** mode (`--go`).

Then press:

- `i` — iOS Simulator  
- `a` — Android Emulator  

On a physical phone: install **Expo Go**, then scan the QR code from the terminal / Dev Tools.

If you see **“No usable data found”** when scanning with the iOS Camera app, you started in **dev-client** mode (custom URL scheme). Use `npm start` / `npx expo start --go` instead, or press `s` in the Expo terminal to switch to Expo Go.

---

## How to know you are ready

### 1) Host tools

```bash
npm run check:env
```

All critical items should pass (warnings about optional tools are OK).

### 2) In-app dashboard

After `npm start`, the app shows **Environment Check**.

- **All critical rows green** → dependency install + Expo runtime look good  
- **Any red** → fix that item before expecting the real app to run  
- **Yellow warnings** on some native modules can appear in Expo Go; they are expected until a native dev client / prebuild is used with the real project

---

## Scripts

| Command | Purpose |
|---|---|
| `npm install` | Install the full dependency tree + apply patches |
| `npm run check:env` | Verify Xcode, simulators, Android SDK, Node, etc. |
| `npm start` | Start Expo and open the dashboard |
| `npm run ios` / `npm run android` | Native run (after local native project generation) |

---

## Note for the buyer

When you receive the **paid** repository, use the same machine setup. You will still need product-specific configuration (env vars, Firebase, store keys, etc.) provided at transfer time — but you will not lose days installing Xcode / Android Studio / Node from scratch.
