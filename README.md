# QC Browser Guard

**QuantiCloud Safe Web companion extension** for Google Chrome and Microsoft Edge — built as a clean, automated Manifest V3 overlay on upstream [uBlock Origin Lite](https://github.com/uBlockOrigin/uBOL-home).

## How It Works
- **Zero-maintenance filter lists:** Every Monday (or whenever you trigger **Actions -> Build & Release QC Browser Guard**), GitHub Actions downloads the latest official upstream **uBlock Origin Lite** Manifest V3 build, applies the QuantiCloud `overlay/`, fixes file permissions, and publishes a store-ready `qc-browser-guard-<version>.zip` under **Releases**.
- **QC Home Shield Companion Strip:** When **QC Home Shield** is running on your Windows PC, the extension popup connects locally to `127.0.0.1:47910` (zero cloud telemetry) to show your Live DNS Shield status and daily blocked count.

## Publishing to Chrome Web Store & Microsoft Edge Add-ons
1. Push this repo to `https://github.com/quanticloud/qc-browser-guard.git`.
2. Open the **Actions** tab on GitHub and click **Build & Release QC Browser Guard -> Run workflow**.
3. Download `qc-browser-guard-<version>.zip` from the new GitHub **Release**.
4. Upload that `.zip` to:
   - **Chrome Web Store Developer Dashboard** (`https://chrome.google.com/webstore/devconsole`)
   - **Microsoft Edge Partner Center** (`https://partner.microsoft.com/dashboard/microsoftedge`)
5. Link `PRIVACY.md` as your privacy policy URL.
6. Once approved, paste your new permanent store URLs into `ChromeBrowserGuardStoreUrl` and `EdgeBrowserGuardStoreUrl` in `QC Home Shield`.

## License & Attribution
Licensed under **GPL-3.0-or-later**. See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
