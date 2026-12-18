import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { UserRole } from '../types'
import { Plus, Search, Download, X, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { statusBadgeClass, formatLabel, formatDate } from '../utils/badges'

export default function EmployeeList() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const isHR = user?.role === UserRole.HR

  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [kpiSetupStatus, setKpiSetupStatus] = useState(searchParams.get('kpiSetupStatus') || '')
  const [showAddModal, setShowAddModal] = useState(false)

  const [form, setForm] = useState({
    employeeId: '',
    name: '',
    email: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    department: '',
    role: '',
    team: '',
    reportingManagerId: '',
    employeeType: 'FULL_TIME',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['employees', search, department, status, kpiSetupStatus],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (department) params.department = department
      if (status) params.status = status
      if (kpiSetupStatus) params.kpiSetupStatus = kpiSetupStatus
      const response = await api.get('/employees', { params })
      return response.data
    },
  })

  const { data: usersData } = useQuery({
    queryKey: ['users-for-manager'],
    enabled: isHR && showAddModal,
    queryFn: async () => {
      const response = await api.get('/users')
      return response.data
    },
  })

  const createMutation = useMutation({
    mutationFn: async (payload: typeof form) => {
      const response = await api.post('/employees', payload)
      return response.data
    },
    onSuccess: (res) => {
      toast.success('New joiner added and 3 monthly reviews scheduled!')
      setShowAddModal(false)
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      queryClient.invalidateQueries({ queryKey: ['hr-dashboard'] })
      if (res?.employee?._id) {
        navigate(`/employees/${res.employee._id}`)
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Failed to add employee')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/employees/${id}`)
    },
    onSuccess: () => {
      toast.success('Employee removed')
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      queryClient.invalidateQueries({ queryKey: ['employees-summary'] })
      queryClient.invalidateQueries({ queryKey: ['hr-dashboard'] })
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Failed to remove employee')
    },
  })

  const employees = data?.employees || []
  const managers = (usersData?.users || usersData || []).filter(
    (u: any) => u.role === 'MANAGER' || u.role === 'HR'
  )

  const handleExportCSV = () => {
    if (!employees.length) {
      toast.error('No employees to export')
      return
    }
    const headers = ['Employee ID', 'Name', 'Email', 'Role', 'Department', 'Team', 'Manager', 'Joining Date', 'Probation End Date', 'KPI Setup', 'Status']
    const csv = [
      headers.join(','),
      ...employees.map((e: any) =>
        [
          e.employeeId,
          `"${e.name}"`,
          e.email,
          `"${e.role}"`,
          `"${e.department}"`,
          `"${e.team || ''}"`,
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
    link.download = `probation-employees-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const getNextAction = (emp: any) => {
    if (emp.kpiSetupStatus === 'PENDING') return { action: 'Assign KPI Template', owner: 'HR' }
    if (emp.kpiSetupStatus === 'DRAFT') return { action: 'Customize & Publish KPIs', owner: 'Manager' }
    const pendingReview = emp.reviews?.find((r: any) => r.status !== 'COMPLETED')
    if (pendingReview) {
      return {
        action: `Month ${pendingReview.month} Review (${formatLabel(pendingReview.status)})`,
        owner: 'HR / Manager',
      }
    }
    if (emp.probationStatus === 'ACTIVE') return { action: 'Final Probation Decision', owner: 'HR / Manager' }
    return { action: 'Closed', owner: '—' }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Employee Probation Tracker</h1>
          <p className="text-gray-600 mt-1">
            {isHR ? 'All employees on probation across departments' : 'Employees assigned to you'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isHR && (
            <>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium"
              >
                <Download size={16} />
                <span>Export CSV</span>
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-sm font-medium"
              >
                <Plus size={16} />
                <span>Add New Joiner</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, ID..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>
        <input
          type="text"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Filter by department..."
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <select
          value={kpiSetupStatus}
          onChange={(e) => setKpiSetupStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">All KPI Setup Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">All Probation Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="EXTENDED">Extended</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="NOT_CONFIRMED">Not Confirmed</option>
          <option value="EXITED">Exited</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-center py-10 text-gray-500">Loading employees...</div>
        ) : employees.length === 0 ? (
          <div className="text-center py-10 text-gray-500">No matching employees found.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-3 px-3">Employee</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Manager</th>
                <th className="py-3 px-3">Joining Date</th>
                <th className="py-3 px-3">Probation End</th>
                <th className="py-3 px-3">KPI Setup</th>
                <th className="py-3 px-3">M1 / M2 / M3 Reviews</th>
                <th className="py-3 px-3">Latest Performance</th>
                <th className="py-3 px-3">Next Action &amp; Owner</th>
                {isHR && <th className="py-3 px-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.map((emp: any) => {
                const next = getNextAction(emp)
                return (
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
                    <td className="py-3 px-3 text-gray-600">{formatDate(emp.joiningDate)}</td>
                    <td className="py-3 px-3 text-gray-600">{formatDate(emp.probationEndDate)}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.kpiSetupStatus)}`}>
                        {formatLabel(emp.kpiSetupStatus)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex gap-1">
                        {[1, 2, 3].map((m) => {
                          const rev = emp.reviews?.find((r: any) => r.month === m)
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
                    <td className="py-3 px-3">
                      <div className="text-xs font-medium text-gray-800">{next.action}</div>
                      <div className="text-xs text-gray-500">Owner: {next.owner}</div>
                    </td>
                    {isHR && (
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (window.confirm(`Remove ${emp.name} (${emp.employeeId})? This will delete their probation record, KPIs, and reviews.`)) {
                              deleteMutation.mutate(emp._id)
                            }
                          }}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                          title="Remove employee"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add New Joiner Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Add New Joiner</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createMutation.mutate(form)
              }}
              className="space-y-4 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Employee ID *</label>
                  <input
                    required
                    value={form.employeeId}
                    onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                    placeholder="BIZ-105"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Joining Date *</label>
                  <input
                    type="date"
                    required
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Jane Doe"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Email (@mobisy.com) *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="jane.doe@mobisy.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Role *</label>
                  <input
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Customer Success Executive"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Department *</label>
                  <input
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Customer Success"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Team / Account</label>
                  <input
                    value={form.team}
                    onChange={(e) => setForm({ ...form, team: e.target.value })}
                    placeholder="Enterprise Accounts"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Reporting Manager *</label>
                  <select
                    required
                    value={form.reportingManagerId}
                    onChange={(e) => setForm({ ...form, reportingManagerId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="">Select manager...</option>
                    {managers.map((m: any) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Adding...' : 'Add Joiner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
