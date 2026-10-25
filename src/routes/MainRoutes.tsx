import { lazy } from 'react';
import { Navigate } from 'react-router';

import MainLayout from 'layout/MainLayout';
import Loadable from 'ui-component/Loadable';
import ErrorBoundary from './ErrorBoundary';

const OverviewPage = Loadable(lazy(() => import('views/dao/OverviewPage')));
const DaosPage = Loadable(lazy(() => import('views/dao/DaosPage')));
const DaoProfilePage = Loadable(lazy(() => import('views/dao/DaoProfilePage')));
const DecisionsPage = Loadable(lazy(() => import('views/dao/DecisionsPage')));
const DecisionDetailPage = Loadable(lazy(() => import('views/dao/DecisionDetailPage')));
const OutcomesPage = Loadable(lazy(() => import('views/dao/OutcomesPage')));
const AccountabilityPage = Loadable(lazy(() => import('views/dao/AccountabilityPage')));
const ComparePage = Loadable(lazy(() => import('views/dao/ComparePage')));
const MethodologyPage = Loadable(lazy(() => import('views/dao/MethodologyPage')));
const NotFoundPage = Loadable(lazy(() => import('views/dao/NotFoundPage')));

// ==============================|| MAIN ROUTING ||============================== //

const MainRoutes = {
  path: '/',
  element: <MainLayout />,
  errorElement: <ErrorBoundary />,
  children: [
    { index: true, element: <Navigate to="overview" replace />, handle: { trackPageView: false } },
    { path: 'overview', element: <OverviewPage /> },
    { path: 'daos', element: <DaosPage /> },
    { path: 'daos/:dao', element: <DaoProfilePage /> },
    { path: 'decisions', element: <DecisionsPage /> },
    { path: 'decisions/:id', element: <DecisionDetailPage /> },
    { path: 'outcomes', element: <OutcomesPage /> },
    { path: 'accountability', element: <AccountabilityPage /> },
    { path: 'compare', element: <ComparePage /> },
    { path: 'methodology', element: <MethodologyPage /> },
    { path: '*', element: <NotFoundPage /> }
  ]
};

export default MainRoutes;
