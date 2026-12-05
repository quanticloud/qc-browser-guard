// QuantiCloud Browser Guard — Localhost Companion Bridge
// Connects strictly to local QC.AgentService (127.0.0.1:47910). Zero cloud telemetry.
(function () {
  const LOCAL_API = "http://127.0.0.1:47910/api/dns/live-stats";

  function mountBar() {
    if (document.getElementById("qc-companion-bar")) return;
    const bar = document.createElement("div");
    bar.id = "qc-companion-bar";
    bar.innerHTML =
      '<div class="qc-brand"><span class="qc-dot"></span><span>QC Browser Guard</span></div>' +
      '<div class="qc-meta" id="qc-companion-meta">Checking QC Home Shield...</div>';
    document.body.prepend(bar);
    pollLocalAgent(bar);
  }

  async function pollLocalAgent(bar) {
    const meta = document.getElementById("qc-companion-meta");
    if (!meta) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const res = await fetch(LOCAL_API, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error("not ok");
      const data = await res.json();
      const active = Boolean(data.isActive ?? data.IsActive);
      const blocked = Number(data.blockedToday ?? data.BlockedToday ?? 0);
      if (active) {
        bar.classList.add("qc-live");
        meta.textContent = `Live DNS Active · ${blocked.toLocaleString()} blocked`;
      } else {
        meta.textContent = "QC Home Shield Ready";
      }
    } catch {
      clearTimeout(timer);
      meta.textContent = "Standalone Mode";
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountBar);
  } else {
    mountBar();
  }
})();
