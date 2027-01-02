const $ = id => document.getElementById(id);

function runChecks(env) {
  const nav = env.navigator || {};
  const checks = [
    { id: "secure-context", label: "HTTPS / secure context", ok: env.isSecureContext === true },
    { id: "webassembly", label: "WebAssembly available", ok: typeof env.WebAssembly === "object" },
    { id: "service-worker", label: "Service Worker available", ok: "serviceWorker" in nav },
    { id: "indexeddb", label: "IndexedDB available", ok: "indexedDB" in env },
    { id: "media-devices", label: "Microphone API available", ok: !!nav.mediaDevices?.getUserMedia },
    { id: "audio-worklet", label: "AudioWorklet available", ok: !!(env.AudioContext || env.webkitAudioContext) },
    { id: "webgpu", label: "WebGPU (optional)", ok: !!nav.gpu, optional: true }
  ];
  return { checks, deviceMemoryGb: Number.isFinite(nav.deviceMemory) ? nav.deviceMemory : null, userAgent: nav.userAgent || "" };
}

if (typeof document !== "undefined") {
  $("run").addEventListener("click", () => {
    const result = runChecks(globalThis);
    const list = $("results");
    list.replaceChildren();
    for (const c of result.checks) {
      const li = document.createElement("li");
      li.className = c.ok ? "ok" : c.optional ? "" : "bad";
      li.textContent = (c.ok ? "PASS " : c.optional ? "N/A " : "FAIL ") + c.label;
      list.append(li);
    }
    const failed = result.checks.filter(c => !c.ok && !c.optional).length;
    $("summary").textContent = failed === 0 ? "All required capabilities present." : failed + " required capability check(s) failed.";
  });
}

export { runChecks };
