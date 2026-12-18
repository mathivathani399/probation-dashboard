import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './stores/authStore'

// Pages
import LoginPage from './pages/LoginPage'
import HRDashboard from './pages/HRDashboard'
import ManagerDashboard from './pages/ManagerDashboard'
import EmployeeDashboard from './pages/EmployeeDashboard'
import EmployeeList from './pages/EmployeeList'
import EmployeeDetail from './pages/EmployeeDetail'
import KPITemplates from './pages/KPITemplates'
import NotificationsPage from './pages/NotificationsPage'

// Layout
import Layout from './components/Layout'

function App() {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toaster position="top-right" />
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          {/* HR Routes */}
          {user?.role === 'HR' && (
            <>
              <Route path="/" element={<HRDashboard />} />
              <Route path="/employees" element={<EmployeeList />} />
              <Route path="/employees/:id" element={<EmployeeDetail />} />
              <Route path="/kpi-templates" element={<KPITemplates />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </>
          )}

          {/* Manager Routes */}
          {user?.role === 'MANAGER' && (
            <>
              <Route path="/" element={<ManagerDashboard />} />
              <Route path="/employees" element={<EmployeeList />} />
              <Route path="/employees/:id" element={<EmployeeDetail />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </>
          )}

          {/* Employee Routes */}
          {user?.role === 'EMPLOYEE' && (
            <>
              <Route path="/" element={<EmployeeDashboard />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </>
          )}

          {/* Redirect unknown routes to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      <Toaster position="top-right" />
    </BrowserRouter>
  )
}

export default App
