import type { createBrowserRouter } from 'react-router-dom';

type AppRouter = ReturnType<typeof createBrowserRouter>;
type RouterState = AppRouter['state'];

// ==============================|| GOOGLE ANALYTICS - SPA PAGE VIEWS ||============================== //

// gtag is initialised in index.html with send_page_view: false (and only outside localhost),
// so every in-app route change has to report its own page_view.
function sendPageView() {
  if (typeof window.gtag !== 'function') return;
  const { origin, pathname, search, hash } = window.location;
  window.gtag('event', 'page_view', {
    page_path: pathname + search + hash,
    page_title: document.title,
    page_location: origin + pathname + search + hash
  });
}

// Redirect-only routes (handle: { trackPageView: false }) are skipped so the target page is counted once.
function isTrackable(state: RouterState) {
  const leaf = state.matches[state.matches.length - 1];
  return (leaf?.route.handle as { trackPageView?: boolean } | undefined)?.trackPageView !== false;
}

export function trackPageViews(router: AppRouter) {
  let lastPathname: string | null = null;

  const track = (state: RouterState) => {
    // Filter changes only replace the query string; a page view is a pathname change.
    if (state.navigation.state !== 'idle' || state.location.pathname === lastPathname || !isTrackable(state)) return;
    lastPathname = state.location.pathname;
    sendPageView();
  };

  track(router.state);
  router.subscribe(track);
}
