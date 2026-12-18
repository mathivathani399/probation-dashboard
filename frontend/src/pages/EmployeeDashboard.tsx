import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import toast from 'react-hot-toast'
import { CheckCircle, Calendar, Target, MessageSquare } from 'lucide-react'
import { statusBadgeClass, formatLabel, formatDate } from '../utils/badges'

export default function EmployeeDashboard() {
  const queryClient = useQueryClient()
  const [kpiUpdates, setKpiUpdates] = useState<Record<string, { actualOutcome: string; achievementStatus: string }>>({})
  const [reviewUpdates, setReviewUpdates] = useState<Record<string, string>>({})

  const { data, isLoading, error } = useQuery({
    queryKey: ['my-probation'],
    queryFn: async () => {
      const response = await api.get('/employees/my-probation')
      return response.data
    },
    retry: false,
  })

  const updateKPIMutation = useMutation({
    mutationFn: async ({ planId, kpiItemId, payload }: { planId: string; kpiItemId: string; payload: any }) => {
      const res = await api.patch(`/kpi-plans/${planId}/kpis/${kpiItemId}`, payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('KPI progress updated!')
      queryClient.invalidateQueries({ queryKey: ['my-probation'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to update KPI'),
  })

  const saveSelfUpdateMutation = useMutation({
    mutationFn: async ({ reviewId, employeeSelfUpdate }: { reviewId: string; employeeSelfUpdate: string }) => {
      const res = await api.patch(`/reviews/${reviewId}`, { employeeSelfUpdate })
      return res.data
    },
    onSuccess: () => {
      toast.success('Self-update saved!')
      queryClient.invalidateQueries({ queryKey: ['my-probation'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to save self-update'),
  })

  const acknowledgeMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      const res = await api.post(`/reviews/${reviewId}/acknowledge`)
      return res.data
    },
    onSuccess: () => {
      toast.success('Review feedback acknowledged!')
      queryClient.invalidateQueries({ queryKey: ['my-probation'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to acknowledge review'),
  })

  if (isLoading) return <div className="text-center py-12">Loading your probation dashboard...</div>

  if (error || !data?.employee) {
    return (
      <div className="card max-w-xl mx-auto text-center py-12 space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">My Probation Dashboard</h1>
        <p className="text-gray-600 text-sm">
          No active probation record is linked to your account yet. Ask HR to add you or load sample data from the HR dashboard.
        </p>
      </div>
    )
  }

  const emp = data.employee
  const reviews = data.reviews || []
  const kpiPlan = emp.kpiPlan

  return (
    <div className="space-y-8">
      {/* Header & Timeline */}
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">My Probation Journey</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.probationStatus)}`}>
                {formatLabel(emp.probationStatus)}
              </span>
            </div>
            <p className="text-gray-600 mt-1">
              {emp.role} · {emp.department} · Manager: <span className="font-medium">{emp.reportingManager?.name}</span>
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-gray-50 p-3 rounded-lg">
            <div>
              <div className="text-xs text-gray-500">Joined</div>
              <div className="font-medium">{formatDate(emp.joiningDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Month 1 Review</div>
              <div className="font-medium">{formatDate(emp.month1ReviewDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Month 2 Review</div>
              <div className="font-medium">{formatDate(emp.month2ReviewDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Probation End</div>
              <div className="font-medium">{formatDate(emp.actualProbationEndDate || emp.probationEndDate)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Published KPIs */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Target className="text-primary-600" size={22} />
          <h2 className="text-xl font-semibold">My 3-Month KPI Plan</h2>
        </div>

        {!kpiPlan || kpiPlan.status !== 'PUBLISHED' ? (
          <div className="card text-sm text-gray-500">
            Your KPI plan is currently {kpiPlan ? 'in Draft with your manager' : 'pending setup by HR'}. Once published, you can update your progress here.
          </div>
        ) : (
          [1, 2, 3].map((m) => {
            const monthKpis = (kpiPlan.kpis || []).filter((k: any) => k.month === m)
            if (monthKpis.length === 0) return null
            return (
              <div key={m} className="card space-y-3">
                <h3 className="text-lg font-semibold">Month {m} KPIs</h3>
                <div className="space-y-3">
                  {monthKpis.map((item: any) => {
                    const draft = kpiUpdates[item._id] || {
                      actualOutcome: item.actualOutcome || '',
                      achievementStatus: item.achievementStatus || 'NOT_STARTED',
                    }
                    return (
                      <div key={item._id} className="p-4 rounded-lg border border-gray-200 space-y-3 text-sm">
                        <div className="flex flex-wrap justify-between gap-2">
                          <div>
                            <span className="text-xs font-semibold uppercase text-primary-600">{item.focusArea}</span>
                            <div className="font-medium text-gray-900">{item.kpi}</div>
                            <div className="text-xs text-gray-500">
                              Measurement: {item.measurement} · Target: <span className="font-medium">{item.target}</span>
                            </div>
                          </div>
                          <select
                            value={draft.achievementStatus}
                            onChange={(e) =>
                              setKpiUpdates({
                                ...kpiUpdates,
                                [item._id]: { ...draft, achievementStatus: e.target.value },
                              })
                            }
                            className="px-2.5 py-1 border border-gray-300 rounded-lg bg-white text-xs h-8"
                          >
                            <option value="NOT_STARTED">Not Started</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="ACHIEVED">Achieved</option>
                            <option value="PARTIALLY_ACHIEVED">Partially Achieved</option>
                            <option value="NOT_ACHIEVED">Not Achieved</option>
                          </select>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={draft.actualOutcome}
                            onChange={(e) =>
                              setKpiUpdates({
                                ...kpiUpdates,
                                [item._id]: { ...draft, actualOutcome: e.target.value },
                              })
                            }
                            placeholder="Add progress notes, actual outcome, or evidence link..."
                            className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                          />
                          <button
                            onClick={() =>
                              updateKPIMutation.mutate({
                                planId: kpiPlan._id,
                                kpiItemId: item._id,
                                payload: draft,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-xs font-medium"
                          >
                            Save Progress
                          </button>
                        </div>

                        {item.managerFeedback && (
                          <div className="text-xs bg-blue-50 text-blue-800 p-2 rounded">
                            <span className="font-medium">Manager Feedback:</span> {item.managerFeedback}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Monthly Reviews */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="text-primary-600" size={22} />
          <h2 className="text-xl font-semibold">Monthly Reviews &amp; Feedback</h2>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {reviews.map((rev: any) => {
            const selfText = reviewUpdates[rev._id] ?? rev.employeeSelfUpdate ?? ''
            return (
              <div key={rev._id} className="card space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">Month {rev.month} Review</h3>
                    <p className="text-xs text-gray-500">Due: {formatDate(rev.dueDate)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {rev.overallStatus && (
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(rev.overallStatus)}`}>
                        {formatLabel(rev.overallStatus)}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(rev.status)}`}>
                      {rev.status}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">My Self-Update</label>
                  <textarea
                    rows={2}
                    value={selfText}
                    disabled={rev.status === 'COMPLETED'}
                    onChange={(e) => setReviewUpdates({ ...reviewUpdates, [rev._id]: e.target.value })}
                    placeholder="Summarize your progress and blockers for this month..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs disabled:bg-gray-50"
                  />
                  {rev.status !== 'COMPLETED' && (
                    <button
                      onClick={() => saveSelfUpdateMutation.mutate({ reviewId: rev._id, employeeSelfUpdate: selfText })}
                      className="mt-2 px-3 py-1.5 rounded-lg bg-gray-800 text-white hover:bg-gray-900 text-xs font-medium"
                    >
                      Save Self-Update
                    </button>
                  )}
                </div>

                {(rev.managerAssessment || rev.hrNotes) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-gray-100 text-xs">
                    {rev.managerAssessment && (
                      <div className="p-2.5 rounded bg-gray-50">
                        <div className="font-medium text-gray-700 flex items-center gap-1 mb-1">
                          <MessageSquare size={13} /> Manager Assessment
                        </div>
                        <p className="text-gray-600">{rev.managerAssessment}</p>
                      </div>
                    )}
                    {rev.hrNotes && (
                      <div className="p-2.5 rounded bg-gray-50">
                        <div className="font-medium text-gray-700 mb-1">HR Discussion Notes</div>
                        <p className="text-gray-600">{rev.hrNotes}</p>
                      </div>
                    )}
                  </div>
                )}

                {rev.status === 'COMPLETED' && (
                  <div className="pt-2 flex items-center justify-between">
                    {rev.employeeAcknowledged ? (
                      <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                        <CheckCircle size={14} /> Acknowledged on {formatDate(rev.acknowledgementDate)}
                      </span>
                    ) : (
                      <button
                        onClick={() => acknowledgeMutation.mutate(rev._id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-medium"
                      >
                        Acknowledge Recorded Feedback
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
