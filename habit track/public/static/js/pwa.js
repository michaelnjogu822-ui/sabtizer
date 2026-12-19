(() => {
  let deferredPrompt = null;

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;

  function createInstallBanner() {
    if (isStandalone || document.getElementById("pwa-install-banner")) return null;
    const banner = document.createElement("aside");
    banner.id = "pwa-install-banner";
    banner.className = "pwa-install-banner";
    banner.setAttribute("aria-label", "Install Steadier");
    banner.hidden = true;
    banner.innerHTML = `
      <span class="pwa-install-icon" aria-hidden="true">S</span>
      <span class="pwa-install-copy">
        <strong>Install Steadier</strong>
        <span id="pwa-install-copy">Keep your habit space close.</span>
      </span>
      <span class="pwa-install-actions">
        <button type="button" class="primary-button" id="pwa-install-button">Install</button>
        <button type="button" class="pwa-install-close" id="pwa-install-close" aria-label="Dismiss install prompt"><i aria-hidden="true">&times;</i></button>
      </span>`;
    document.body.appendChild(banner);

    document.getElementById("pwa-install-close").addEventListener("click", () => {
      banner.hidden = true;
      sessionStorage.setItem("steadier-install-dismissed", "true");
    });
    document.getElementById("pwa-install-button").addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        banner.hidden = true;
      } else if (isIosDevice()) {
        banner.hidden = true;
        showIosInstructions();
      }
    });
    return banner;
  }

  function isIosDevice() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
      || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  }

  function showIosInstructions() {
    const modal = document.createElement("div");
    modal.className = "pwa-ios-modal";
    modal.innerHTML = `
      <div class="pwa-ios-card" role="dialog" aria-modal="true" aria-labelledby="pwa-ios-title">
        <button type="button" class="pwa-install-close" aria-label="Close" id="pwa-ios-close">&times;</button>
        <span class="pwa-install-icon" aria-hidden="true">S</span>
        <h2 id="pwa-ios-title">Add Steadier to your Home Screen</h2>
        <ol>
          <li>Open this page in Safari.</li>
          <li>Tap the <strong>Share</strong> button.</li>
          <li>Choose <strong>Add to Home Screen</strong>.</li>
        </ol>
        <button type="button" class="primary-button" id="pwa-ios-done">Done</button>
      </div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector("#pwa-ios-close").addEventListener("click", close);
    modal.querySelector("#pwa-ios-done").addEventListener("click", close);
  }

  function showOfflineIndicator() {
    if (document.getElementById("offline-indicator")) return;
    const indicator = document.createElement("div");
    indicator.id = "offline-indicator";
    indicator.className = "offline-indicator";
    indicator.setAttribute("role", "status");
    indicator.textContent = "Offline · Server actions need a connection";
    document.body.appendChild(indicator);
  }

  function hideOfflineIndicator() {
    document.getElementById("offline-indicator")?.remove();
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    if (sessionStorage.getItem("steadier-install-dismissed") === "true") return;
    const banner = createInstallBanner();
    if (banner) {
      banner.hidden = false;
      document.getElementById("pwa-install-copy").textContent =
        "Install for quick, app-like access.";
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    document.getElementById("pwa-install-banner")?.remove();
  });

  window.addEventListener("offline", showOfflineIndicator);
  window.addEventListener("online", () => {
    hideOfflineIndicator();
    if (window.location.pathname === "/offline") window.location.assign("/");
  });

  if (!window.navigator.onLine) showOfflineIndicator();

  if ("serviceWorker" in window.navigator) {
    window.addEventListener("load", () => {
      window.navigator.serviceWorker.register("/service-worker.js", { scope: "/" })
        .then(registration => {
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            worker?.addEventListener("statechange", () => {
              if (worker.state === "activated") {
                window.dispatchEvent(new CustomEvent("steadier:pwa-updated"));
              }
            });
          });
        })
        .catch(() => {});
    });
  }

  if (isIosDevice() && !isStandalone
      && sessionStorage.getItem("steadier-install-dismissed") !== "true") {
    window.addEventListener("load", () => {
      const banner = createInstallBanner();
      if (banner) {
        document.getElementById("pwa-install-copy").textContent =
          "Add Steadier from Safari.";
        banner.hidden = false;
      }
    });
  }

  createInstallBanner();
})();
