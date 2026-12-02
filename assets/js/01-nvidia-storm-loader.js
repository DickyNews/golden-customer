(function () {
  const loader = document.getElementById("nvidiaStormLoader");
  if (!loader) return;

  const minimumDisplayMs = 950;
  const fallbackDelayMs = 8000;
  const fadeOutMs = 450;
  const startedAt = performance.now();

  let dismissed = false;
  let fallbackTimer;

  function dismissLoader() {
    if (dismissed) return;
    dismissed = true;
    window.clearTimeout(fallbackTimer);

    const remainingDisplayMs = Math.max(
      0,
      minimumDisplayMs - (performance.now() - startedAt)
    );

    window.setTimeout(function () {
      if (!loader.isConnected) return;

      loader.classList.add("is-done");
      window.setTimeout(function () {
        loader.remove();
      }, fadeOutMs);
    }, remainingDisplayMs);
  }

  // Wait for the page load event; use a longer fail-safe for stalled resources.
  fallbackTimer = window.setTimeout(dismissLoader, fallbackDelayMs);

  if (document.readyState === "complete") {
    dismissLoader();
  } else {
    window.addEventListener("load", dismissLoader, { once: true });
  }
})();
