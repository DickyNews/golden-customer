(function () {
  const loader = document.getElementById("nvidiaStormLoader");
  if (!loader) return;

  const startedAt = performance.now();
  let dismissed = false;
  let fallbackTimer;

  function dismissLoader() {
    if (dismissed) return;
    dismissed = true;
    window.clearTimeout(fallbackTimer);

    // Keep the intro visible briefly, but never wait longer than necessary.
    const minimumDisplay = 950;
    const remaining = Math.max(0, minimumDisplay - (performance.now() - startedAt));

    window.setTimeout(function () {
      if (!loader.isConnected) return;
      loader.classList.add("is-done");
      window.setTimeout(function () {
        loader.remove();
      }, 450);
    }, remaining);
  }

  // A single fallback prevents the overlay from becoming stuck if load never fires.
  fallbackTimer = window.setTimeout(dismissLoader, 1800);

  if (document.readyState === "complete") {
    dismissLoader();
  } else {
    window.addEventListener("load", dismissLoader, { once: true });
  }
})();
