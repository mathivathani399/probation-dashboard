import { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { Bell, Users, LayoutDashboard, FileText, LogOut } from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { user, clearAuth } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200">
        <div className="p-6">
          <img src="/bizom-logo.png" alt="Bizom" className="h-10 object-contain mb-1" />
          <p className="text-sm text-gray-500">Probation Dashboard</p>
        </div>

        <nav className="px-4 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 transition"
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </Link>

          {(user?.role === 'HR' || user?.role === 'MANAGER') && (
            <Link
              to="/employees"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 transition"
            >
              <Users size={20} />
              <span>Employees</span>
            </Link>
          )}

          {user?.role === 'HR' && (
            <Link
              to="/kpi-templates"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 transition"
            >
              <FileText size={20} />
              <span>KPI Templates</span>
            </Link>
          )}

          <Link
            to="/notifications"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 transition"
          >
            <Bell size={20} />
            <span>Notifications</span>
          </Link>
        </nav>

        <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3">
            <img
              src={user?.picture || `https://ui-avatars.com/api/?name=${user?.name}`}
              alt={user?.name}
              className="w-10 h-10 rounded-full"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
