import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { DashboardStats, Employee } from '../types'
import { Users, AlertCircle, CheckCircle, Clock, FileText, CalendarCheck, Database, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { statusBadgeClass, formatLabel, formatDate } from '../utils/badges'

export default function HRDashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [selectedMonth, setSelectedMonth] = useState('')
  const [seeding, setSeeding] = useState(false)

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['hr-dashboard', selectedMonth],
    queryFn: async () => {
      const params = selectedMonth ? { month: `${selectedMonth}-01` } : {}
      const response = await api.get('/dashboard/hr', { params })
      return response.data
    },
  })

  const { data: empData } = useQuery<{ employees: any[]; total: number }>({
    queryKey: ['employees-summary'],
    queryFn: async () => {
      const response = await api.get('/employees')
      return response.data
    },
  })

  const handleSeed = async () => {
    try {
      setSeeding(true)
      const res = await api.post('/auth/dev-seed')
      toast.success(res.data.message || 'Sample data loaded!')
      queryClient.invalidateQueries()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to seed data')
    } finally {
      setSeeding(false)
    }
  }

  const handleExportCSV = () => {
    const rows = empData?.employees || []
    if (!rows.length) {
      toast.error('No employees to export')
      return
    }
    const headers = ['Employee ID', 'Name', 'Email', 'Role', 'Department', 'Manager', 'Joining Date', 'Probation End Date', 'KPI Setup', 'Status']
    const csv = [
      headers.join(','),
      ...rows.map((e: any) =>
        [
          e.employeeId,
          `"${e.name}"`,
          e.email,
          `"${e.role}"`,
          `"${e.department}"`,
          `"${e.reportingManager?.name || ''}"`,
          formatDate(e.joiningDate),
          formatDate(e.probationEndDate),
          e.kpiSetupStatus,
          e.probationStatus,
        ].join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `probation-tracker-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return <div className="text-center py-12">Loading...</div>
  }

  const employees = empData?.employees || []

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">HR Overview Dashboard</h1>
          <p className="text-gray-600 mt-1">Monitor probation stages, KPI readiness, monthly reviews, and confirmations.</p>
        </div>
        <div className="flex items-center gap-3">
          {import.meta.env.DEV && (stats?.currentlyOnProbation || 0) === 0 && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 text-sm font-medium"
            >
              <Database size={16} />
              <span>{seeding ? 'Seeding...' : 'Load Sample Data'}</span>
            </button>
          )}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium"
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => navigate('/employees')}
            className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-sm font-medium"
          >
            Open Employee Tracker
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          title="Currently on Probation"
          value={stats?.currentlyOnProbation || 0}
          icon={<Users className="text-primary-600" size={24} />}
          onClick={() => navigate('/employees')}
        />
        <MetricCard
          title="KPI Setup Pending"
          value={stats?.kpiSetupPending || 0}
          icon={<FileText className="text-orange-600" size={24} />}
          onClick={() => navigate('/employees?kpiSetupStatus=PENDING')}
        />
        <MetricCard
          title="Reviews Overdue"
          value={stats?.reviews.overdue || 0}
          icon={<AlertCircle className="text-red-600" size={24} />}
          onClick={() => navigate('/employees')}
        />
        <MetricCard
          title="Reviews Due (7 days)"
          value={stats?.reviews.due || 0}
          icon={<Clock className="text-yellow-600" size={24} />}
          onClick={() => navigate('/employees')}
        />
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-600 text-sm">Confirmations Due</p>
            <CalendarCheck className="text-emerald-600" size={22} />
          </div>
          <p className="text-3xl font-bold">{stats?.confirmationsDue || 0}</p>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="mt-2 w-full text-xs border border-gray-200 rounded px-2 py-1 text-gray-600"
            title="Filter confirmations due by month"
          />
        </div>
      </div>

      {/* Probation Stages & Performance Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Probation Stages</h2>
          <div className="grid grid-cols-3 gap-4">
            <button
              onClick={() => navigate('/employees?month=1')}
              className="p-4 rounded-lg bg-primary-50 hover:bg-primary-100 transition text-center"
            >
              <div className="text-3xl font-bold text-primary-600">{stats?.byMonth.month1 || 0}</div>
              <div className="text-gray-700 text-sm font-medium mt-1">Month 1</div>
            </button>
            <button
              onClick={() => navigate('/employees?month=2')}
              className="p-4 rounded-lg bg-primary-50 hover:bg-primary-100 transition text-center"
            >
              <div className="text-3xl font-bold text-primary-600">{stats?.byMonth.month2 || 0}</div>
              <div className="text-gray-700 text-sm font-medium mt-1">Month 2</div>
            </button>
            <button
              onClick={() => navigate('/employees?month=3')}
              className="p-4 rounded-lg bg-primary-50 hover:bg-primary-100 transition text-center"
            >
              <div className="text-3xl font-bold text-primary-600">{stats?.byMonth.month3 || 0}</div>
              <div className="text-gray-700 text-sm font-medium mt-1">Month 3</div>
            </button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Performance Status</h2>
          <div className="grid grid-cols-3 gap-4">
            <StatusCard
              title="On Track"
              count={stats?.status.onTrack || 0}
              color="green"
              icon={<CheckCircle size={20} />}
            />
            <StatusCard
              title="Needs Attention"
              count={stats?.status.needsAttention || 0}
              color="yellow"
              icon={<AlertCircle size={20} />}
            />
            <StatusCard
              title="At Risk"
              count={stats?.status.atRisk || 0}
              color="red"
              icon={<AlertCircle size={20} />}
            />
          </div>
        </div>
      </div>

      {/* Employee Tracker Snapshot */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Joiners & Probation Tracker</h2>
          <button
            onClick={() => navigate('/employees')}
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            View all ({employees.length}) →
          </button>
        </div>

        {employees.length === 0 ? (
          <p className="text-gray-500 text-sm py-6 text-center">
            No employees on probation yet. Click "Load Sample Data" or add a new joiner in the Employee Tracker.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Manager</th>
                  <th className="py-3 px-3">KPI Setup</th>
                  <th className="py-3 px-3">Reviews (M1 / M2 / M3)</th>
                  <th className="py-3 px-3">Latest Status</th>
                  <th className="py-3 px-3">Probation End</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {employees.slice(0, 6).map((emp: Employee & { reviews?: any[]; latestOverallStatus?: string }) => (
                  <tr
                    key={emp._id}
                    onClick={() => navigate(`/employees/${emp._id}`)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="py-3 px-3">
                      <div className="font-medium text-gray-900">{emp.name}</div>
                      <div className="text-xs text-gray-500">{emp.employeeId} · {emp.department}</div>
                    </td>
                    <td className="py-3 px-3 text-gray-700">{emp.role}</td>
                    <td className="py-3 px-3 text-gray-700">{emp.reportingManager?.name || '—'}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.kpiSetupStatus)}`}>
                        {formatLabel(emp.kpiSetupStatus)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex gap-1">
                        {[1, 2, 3].map((m) => {
                          const rev = emp.reviews?.find((r) => r.month === m)
                          return (
                            <span
                              key={m}
                              className={`px-2 py-0.5 rounded text-xs font-medium ${statusBadgeClass(rev?.status || 'PENDING')}`}
                              title={`Month ${m}: ${rev?.status || 'PENDING'}`}
                            >
                              M{m}
                            </span>
                          )
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      {emp.latestOverallStatus ? (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.latestOverallStatus)}`}>
                          {formatLabel(emp.latestOverallStatus)}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">Unreviewed</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-gray-600">{formatDate(emp.probationEndDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function MetricCard({ title, value, icon, onClick }: { title: string; value: number; icon: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card text-left hover:shadow-md transition-shadow w-full"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
        </div>
        <div>{icon}</div>
      </div>
    </button>
  )
}

function StatusCard({ title, count, color, icon }: { title: string; count: number; color: string; icon: React.ReactNode }) {
  const colorClasses = {
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    red: 'bg-red-50 text-red-700',
  }

  return (
    <div className={`p-4 rounded-lg ${colorClasses[color as keyof typeof colorClasses]}`}>
      <div className="flex items-center gap-2 mb-1 text-sm">
        {icon}
        <span className="font-medium">{title}</span>
      </div>
      <div className="text-2xl font-bold">{count}</div>
    </div>
  )
}
