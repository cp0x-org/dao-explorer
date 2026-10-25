import { createBrowserRouter } from 'react-router-dom';

import { trackPageViews } from 'utils/analytics';

// routes
import MainRoutes from './MainRoutes';

// ==============================|| ROUTING RENDER ||============================== //

const router = createBrowserRouter([MainRoutes], {
  basename: import.meta.env.VITE_APP_BASE_NAME
});

trackPageViews(router);

export default router;
