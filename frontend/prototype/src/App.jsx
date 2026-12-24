import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const HomePage = lazy(() => import('./pages/HomePage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const ResultAnalysisPage = lazy(() => import('./pages/ResultAnalysisPage'))
const WorkspaceDataPage = lazy(() => import('./pages/WorkspaceDataPage'))

const roleRoutes = [
  ['/user/basic', 'USER'],
  ['/admin', 'ADMIN'],
  ['/manager', 'MANAGER'],
  ['/user/terminology', 'TERMINOLOGY'],
  ['/user/result-analysis', 'RESULT_ANALYST'],
  ['/user/ai-labeling', 'AI_LABELER'],
  ['/user/manual-labeling', 'MANUAL_LABELER'],
  ['/user/manual-review', 'REVIEWER'],
]

function RouteFallback() {
  return (
    <div className="aair-route-loading" role="status" aria-live="polite" style={{ padding: '48px 24px', textAlign: 'center', color: '#03195b', fontWeight: 600 }}>
      Loading workspace…
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        {roleRoutes.map(([path, role]) => (
          <Route
            element={(
              <ProtectedRoute allowedRoles={[role]}>
                <DashboardPage />
              </ProtectedRoute>
            )}
            key={path}
            path={path}
          />
        ))}
        {roleRoutes.map(([path, role]) => (
          <Route element={<ProtectedRoute allowedRoles={[role]}><WorkspaceDataPage /></ProtectedRoute>} key={`${path}-data`} path={`${path}/data`} />
        ))}
        <Route
          element={<ProtectedRoute allowedRoles={['RESULT_ANALYST']}><ResultAnalysisPage /></ProtectedRoute>}
          path="/user/result-analysis/analysis"
        />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
