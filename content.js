// Handle browse-page overlays while the extension is enabled in the browser.
(() => {
    const CONTROLLER_KEY = '__householdNoMoreController';
    if (window[CONTROLLER_KEY]) return;

    const MODAL_SELECTOR = '.nf-modal.interstitial-full-screen, .nf-modal.uma-modal.two-section-uma, [data-uia="clcsModal"]';
    const HOUSEHOLD_MARKERS = '[data-uia="EBI_MOBILE_WATCH_TEMPORARILY"], [data-uia="EBI_BORROWER_CREATE_ACCOUNT_OR_SIGNOUT"]';
    const LEGACY_MODAL_SELECTOR = '.nf-modal.interstitial-full-screen, .nf-modal.uma-modal.two-section-uma';
    const hiddenOverlays = new Map();
    let scheduledFrame = null;

    function restoreOverlay(overlay, { value, priority }) {
        if (value) overlay.style.setProperty('display', value, priority);
        else overlay.style.removeProperty('display');
    }

    function hideHouseholdOverlays() {
        for (const [overlay, original] of hiddenOverlays) {
            if (!overlay.isConnected) {
                restoreOverlay(overlay, original);
                hiddenOverlays.delete(overlay);
            }
        }

        const overlays = new Set();
        // A playback dialog must be handled before Netflix opens it. CSS hiding
        // leaves the player minimized and its native controls unmounted.
        if (!location.pathname.startsWith('/watch/')) document.querySelectorAll(MODAL_SELECTOR).forEach(modal => {
            // clcsModal is also used for unrelated dialogs. Only hide the
            // household prompt identified in the current Netflix UI.
            if (!modal.matches(LEGACY_MODAL_SELECTOR) && !modal.querySelector(HOUSEHOLD_MARKERS)) return;

            const overlay = modal.closest('[data-uia="nf-modal-background"]') || modal;
            overlays.add(overlay);
            if (!hiddenOverlays.has(overlay)) {
                hiddenOverlays.set(overlay, {
                    value: overlay.style.getPropertyValue('display'),
                    priority: overlay.style.getPropertyPriority('display')
                });
            }
            // Preserve React's DOM so future navigation and dialogs still work.
            overlay.style.setProperty('display', 'none', 'important');
        });
        // Netflix can reuse a modal's background for another dialog or route.
        hiddenOverlays.forEach((original, overlay) => {
            if (!overlays.has(overlay)) {
                restoreOverlay(overlay, original);
                hiddenOverlays.delete(overlay);
            }
        });
    }

    const observer = new MutationObserver(() => {
        if (scheduledFrame !== null) return;
        scheduledFrame = requestAnimationFrame(() => {
            scheduledFrame = null;
            hideHouseholdOverlays();
        });
    });

    window[CONTROLLER_KEY] = true;
    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-uia']
    });
    hideHouseholdOverlays();
})();
