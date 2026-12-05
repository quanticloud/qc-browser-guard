import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TMP = path.join(ROOT, "tmp");
const DIST = path.join(ROOT, "dist");
const UNPACKED = path.join(DIST, "chrome-unpacked");
const OVERLAY = path.join(ROOT, "overlay");

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

async function fetchUpstreamChromium() {
  rmrf(TMP);
  fs.mkdirSync(TMP, { recursive: true });

  const localZip = process.env.UPSTREAM_ZIP;
  if (localZip && fs.existsSync(localZip)) {
    console.log(`Using local upstream zip: ${localZip}`);
    execFileSync("unzip", ["-q", localZip, "-d", UNPACKED]);
    return;
  }

  console.log("Fetching latest upstream uBlock Origin Lite release metadata...");
  const headers = { "User-Agent": "qc-browser-guard-builder" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch("https://api.github.com/repos/uBlockOrigin/uBOL-home/releases/latest", { headers });
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  const release = await res.json();

  const asset = (release.assets || []).find(
    (a) => /chromium/i.test(a.name) && a.name.endsWith(".zip")
  );

  if (asset) {
    const zipPath = path.join(TMP, asset.name);
    console.log(`Downloading ${asset.name}...`);
    const dl = await fetch(asset.browser_download_url, { headers });
    if (!dl.ok) throw new Error(`Download failed: ${dl.status}`);
    fs.writeFileSync(zipPath, Buffer.from(await dl.arrayBuffer()));
    execFileSync("unzip", ["-q", zipPath, "-d", UNPACKED]);
  } else {
    console.log("No Chromium release zip asset found — cloning uBOL-home/chromium fallback...");
    const repoDir = path.join(TMP, "uBOL-home");
    execFileSync("git", ["clone", "--depth", "1", "https://github.com/uBlockOrigin/uBOL-home.git", repoDir], { stdio: "inherit" });
    copyDir(path.join(repoDir, "chromium"), UNPACKED);
  }
}

function fixPermissions(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      fs.chmodSync(full, 0o755);
      fixPermissions(full);
    } else {
      fs.chmodSync(full, 0o644);
    }
  }
}

function injectHtml(filePath, tags) {
  if (!fs.existsSync(filePath)) return;
  let html = fs.readFileSync(filePath, "utf8");
  if (!html.includes("qc-theme.css")) {
    html = html.replace("</head>", `  ${tags}
</head>`);
    fs.writeFileSync(filePath, html, "utf8");
  }
}

function applyOverlay() {
  copyDir(OVERLAY, UNPACKED);

  const manifestPath = path.join(UNPACKED, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  manifest.name = "QC Browser Guard";
  manifest.short_name = "QC Guard";
  manifest.description =
    "QuantiCloud Safe Web companion — blocks streaming pop-ups, ads, trackers & fake CAPTCHAs alongside QC Home Shield.";

  // Update icons to QuantiCloud shield PNGs
  manifest.icons = {
    "16": "img/icon_16.png",
    "32": "img/icon_32.png",
    "64": "img/icon_64.png",
    "128": "img/icon_128.png",
  };
  if (manifest.action && manifest.action.default_icon) {
    manifest.action.default_icon = {
      "16": "img/icon_16.png",
      "32": "img/icon_32.png",
      "64": "img/icon_64.png",
    };
  }

  // Allow read-only localhost status check for QC Home Shield desktop service
  const hp = new Set(manifest.host_permissions || []);
  hp.add("http://127.0.0.1:47910/*");
  manifest.host_permissions = Array.from(hp);

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "
", "utf8");

  // Inject QC theme + localhost companion bridge into popup and dashboard
  injectHtml(
    path.join(UNPACKED, "popup.html"),
    '<link rel="stylesheet" href="css/qc-theme.css">
  <script src="js/qc-bridge.js" defer></script>'
  );
  injectHtml(
    path.join(UNPACKED, "dashboard.html"),
    '<link rel="stylesheet" href="css/qc-theme.css">'
  );

  return manifest.version;
}

async function main() {
  rmrf(DIST);
  fs.mkdirSync(UNPACKED, { recursive: true });

  await fetchUpstreamChromium();
  fixPermissions(UNPACKED);
  const version = applyOverlay();

  const outZip = path.join(DIST, `qc-browser-guard-${version}.zip`);
  execFileSync("zip", ["-qr", outZip, "."], { cwd: UNPACKED });

  // Write version metadata for GitHub Actions release step
  fs.writeFileSync(path.join(DIST, "version.txt"), version + "
", "utf8");
  rmrf(TMP);

  console.log(`Built ${outZip} (upstream uBOL version ${version})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
