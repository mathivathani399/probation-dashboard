import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Users, FileText, Clock, CalendarCheck, ArrowRight } from 'lucide-react'
import { statusBadgeClass, formatLabel, formatDate } from '../utils/badges'

export default function ManagerDashboard() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['manager-dashboard'],
    queryFn: async () => {
      const response = await api.get('/dashboard/manager')
      return response.data
    },
  })

  if (isLoading) {
    return <div className="text-center py-12">Loading...</div>
  }

  const employees = data?.employees || []
  const upcomingReviews = data?.upcomingReviews || []
  const kpiPendingEmployees = data?.kpiPendingEmployees || []
  const probationsEndingSoon = data?.probationsEndingSoon || []

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Customize team KPIs, track monthly progress, and submit probation recommendations.
          </p>
        </div>
        <button
          onClick={() => navigate('/employees')}
          className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-sm font-medium"
        >
          View Assigned Employees
        </button>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Assigned on Probation</p>
            <p className="text-3xl font-bold mt-1">{data?.totalEmployees || 0}</p>
          </div>
          <Users className="text-primary-600" size={26} />
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">KPI Plans Pending Publish</p>
            <p className="text-3xl font-bold mt-1">{data?.kpiPendingCount || 0}</p>
          </div>
          <FileText className="text-orange-600" size={26} />
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Upcoming Reviews (30d)</p>
            <p className="text-3xl font-bold mt-1">{upcomingReviews.length}</p>
          </div>
          <Clock className="text-yellow-600" size={26} />
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Probations Ending Soon</p>
            <p className="text-3xl font-bold mt-1">{probationsEndingSoon.length}</p>
          </div>
          <CalendarCheck className="text-emerald-600" size={26} />
        </div>
      </div>

      {/* Action Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* KPI Plans Pending */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileText size={18} className="text-orange-600" />
            <span>KPI Setup &amp; Publish Needed</span>
          </h2>
          {kpiPendingEmployees.length === 0 ? (
            <p className="text-sm text-gray-500">All assigned KPI plans are published.</p>
          ) : (
            <div className="space-y-3">
              {kpiPendingEmployees.map((emp: any) => (
                <div
                  key={emp.id}
                  onClick={() => navigate(`/employees/${emp.id}`)}
                  className="p-3 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium text-gray-900">{emp.name}</div>
                    <div className="text-xs text-gray-600">
                      {emp.employeeId} · Joined {formatDate(emp.joiningDate)}
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-orange-700" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Reviews */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock size={18} className="text-yellow-600" />
            <span>Upcoming Monthly Reviews</span>
          </h2>
          {upcomingReviews.length === 0 ? (
            <p className="text-sm text-gray-500">No reviews due in the next 30 days.</p>
          ) : (
            <div className="space-y-3">
              {upcomingReviews.map((rev: any) => (
                <div
                  key={rev.reviewId}
                  onClick={() => navigate(`/employees/${rev.employee?._id}`)}
                  className="p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium text-gray-900">{rev.employee?.name}</div>
                    <div className="text-xs text-gray-600">
                      Month {rev.month} Review · Due {formatDate(rev.dueDate)} ({rev.daysUntil}d)
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-gray-500" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Probations Ending Soon */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CalendarCheck size={18} className="text-emerald-600" />
            <span>Probations Ending Soon</span>
          </h2>
          {probationsEndingSoon.length === 0 ? (
            <p className="text-sm text-gray-500">No probations ending within 30 days.</p>
          ) : (
            <div className="space-y-3">
              {probationsEndingSoon.map((emp: any) => (
                <div
                  key={emp.id}
                  onClick={() => navigate(`/employees/${emp.id}`)}
                  className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium text-gray-900">{emp.name}</div>
                    <div className="text-xs text-gray-600">
                      Ends {formatDate(emp.probationEndDate)} ({emp.daysUntil}d left)
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-emerald-700" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team Members Table */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">My Team on Probation</h2>
        {employees.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">No employees currently assigned to you.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Role / Team</th>
                  <th className="py-3 px-3">Joining Date</th>
                  <th className="py-3 px-3">Probation End</th>
                  <th className="py-3 px-3">KPI Setup</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {employees.map((emp: any) => (
                  <tr
                    key={emp._id}
                    onClick={() => navigate(`/employees/${emp._id}`)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="py-3 px-3">
                      <div className="font-medium text-gray-900">{emp.name}</div>
                      <div className="text-xs text-gray-500">{emp.employeeId}</div>
                    </td>
                    <td className="py-3 px-3 text-gray-700">
                      {emp.role}
                      {emp.team ? <span className="text-gray-400"> · {emp.team}</span> : null}
                    </td>
                    <td className="py-3 px-3 text-gray-600">{formatDate(emp.joiningDate)}</td>
                    <td className="py-3 px-3 text-gray-600">{formatDate(emp.probationEndDate)}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.kpiSetupStatus)}`}>
                        {formatLabel(emp.kpiSetupStatus)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.probationStatus)}`}>
                        {formatLabel(emp.probationStatus)}
                      </span>
                    </td>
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
