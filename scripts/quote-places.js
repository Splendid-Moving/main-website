// Starts Google Places after the opening quote step has painted.
// Keep the picker inline on phones and switch to manual entry if loading fails.
(() => {
  const source = document.currentScript.dataset.mapsSrc;
  let started = false;
  let timeout;

  function waitForFirstPaint() {
    return new Promise((resolve) => {
      if (!window.PerformanceObserver?.supportedEntryTypes?.includes("paint")) {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
        return;
      }
      const observer = new PerformanceObserver((entries) => {
        if (!entries.getEntriesByName("first-contentful-paint").length) return;
        observer.disconnect();
        resolve();
      });
      observer.observe({ type: "paint", buffered: true });
    });
  }

  window.quotePlacesFailed = () => {
    clearTimeout(timeout);
    if (window.splendidPlacesUnavailable) return;
    window.splendidPlacesUnavailable = true;
    window.dispatchEvent(new Event("splendid:places-unavailable"));
  };
  window.gm_authFailure = window.quotePlacesFailed;
  window.initQuotePlaces = async () => {
    try {
      await google.maps.importLibrary("places");
      clearTimeout(timeout);
    } catch {
      window.quotePlacesFailed();
    }
  };

  window.loadQuotePlaces = async () => {
    if (started || window.splendidPlacesUnavailable) return;
    started = true;
    await waitForFirstPaint();
    if (!document.querySelector("#quote-step gmp-place-autocomplete")) {
      started = false;
      return;
    }

    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      String(query).replace(/\s/g, "").toLowerCase() ===
      "onlyscreenand(max-width:450px)"
        ? original("not all")
        : original(query);

    const script = document.createElement("script");
    script.src = source;
    script.async = true;
    script.addEventListener("error", window.quotePlacesFailed, { once: true });
    timeout = setTimeout(window.quotePlacesFailed, 8000);
    document.head.append(script);
  };
})();
