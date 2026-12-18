import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { UserRole } from '../types'
import toast from 'react-hot-toast'
import { ArrowLeft, CheckCircle, Plus, Trash2, Send, RotateCcw, ShieldCheck } from 'lucide-react'
import { statusBadgeClass, formatLabel, formatDate } from '../utils/badges'

export default function EmployeeDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  const isHR = user?.role === UserRole.HR
  const isManager = user?.role === UserRole.MANAGER
  const canManageKPIs = isHR || isManager

  const [activeTab, setActiveTab] = useState<'kpis' | 'reviews' | 'decision'>('kpis')
  const [selectedTemplateId, setSelectedTemplateId] = useState('')

  // Add KPI modal state
  const [showAddKPI, setShowAddKPI] = useState(false)
  const [newKPI, setNewKPI] = useState({ month: 1 as 1 | 2 | 3, focusArea: '', kpi: '', measurement: '', target: '' })
  const [changeReason, setChangeReason] = useState('')

  // Review editing state keyed by reviewId
  const [reviewEdits, setReviewEdits] = useState<Record<string, any>>({})

  // Final decision state
  const [decisionForm, setDecisionForm] = useState({
    decision: 'CONFIRMED',
    remarks: '',
    extensionEndDate: '',
    extensionReason: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['employee-detail', id],
    queryFn: async () => {
      const response = await api.get(`/employees/${id}`)
      return response.data
    },
  })

  const { data: templatesData } = useQuery({
    queryKey: ['kpi-templates'],
    enabled: isHR,
    queryFn: async () => {
      const response = await api.get('/kpi-templates')
      return response.data
    },
  })

  const triggerMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/kpi-plans/trigger', {
        employeeId: id,
        templateId: selectedTemplateId,
      })
      return res.data
    },
    onSuccess: () => {
      toast.success('KPI setup triggered and manager notified!')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to trigger KPI setup'),
  })

  const publishMutation = useMutation({
    mutationFn: async (planId: string) => {
      const res = await api.post(`/kpi-plans/${planId}/publish`)
      return res.data
    },
    onSuccess: () => {
      toast.success('KPI Plan published! Employee and HR notified.')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to publish KPI plan'),
  })

  const customizeMutation = useMutation({
    mutationFn: async ({ planId, kpis, reason }: { planId: string; kpis: any[]; reason?: string }) => {
      const res = await api.patch(`/kpi-plans/${planId}/customize`, { kpis, reason })
      return res.data
    },
    onSuccess: () => {
      toast.success('KPI Plan updated!')
      setShowAddKPI(false)
      setChangeReason('')
      setNewKPI({ month: 1, focusArea: '', kpi: '', measurement: '', target: '' })
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to update KPI plan'),
  })

  const updateKPIItemMutation = useMutation({
    mutationFn: async ({ planId, kpiItemId, payload }: { planId: string; kpiItemId: string; payload: any }) => {
      const res = await api.patch(`/kpi-plans/${planId}/kpis/${kpiItemId}`, payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('KPI updated')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to update KPI item'),
  })

  const saveReviewMutation = useMutation({
    mutationFn: async ({ reviewId, payload }: { reviewId: string; payload: any }) => {
      const res = await api.patch(`/reviews/${reviewId}`, payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('Review saved!')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to save review'),
  })

  const completeReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      const res = await api.post(`/reviews/${reviewId}/complete`, { actualDate: new Date().toISOString() })
      return res.data
    },
    onSuccess: () => {
      toast.success('Review marked complete!')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to complete review'),
  })

  const reopenReviewMutation = useMutation({
    mutationFn: async ({ reviewId, reason }: { reviewId: string; reason: string }) => {
      const res = await api.post(`/reviews/${reviewId}/reopen`, { reason })
      return res.data
    },
    onSuccess: () => {
      toast.success('Review reopened with audit trail preserved.')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to reopen review'),
  })

  const closeProbationMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/employees/${id}/close-probation`, decisionForm)
      return res.data
    },
    onSuccess: () => {
      toast.success('Final probation decision recorded!')
      queryClient.invalidateQueries({ queryKey: ['employee-detail', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to record decision'),
  })

  const deleteEmployeeMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/employees/${id}`)
    },
    onSuccess: () => {
      toast.success('Employee removed')
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      queryClient.invalidateQueries({ queryKey: ['employees-summary'] })
      queryClient.invalidateQueries({ queryKey: ['hr-dashboard'] })
      navigate('/employees')
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to remove employee'),
  })

  if (isLoading) return <div className="text-center py-12">Loading probation profile...</div>
  if (!data?.employee) return <div className="text-center py-12 text-red-600">Employee not found</div>

  const emp = data.employee
  const reviews = data.reviews || []
  const kpiPlan = emp.kpiPlan
  const templates = templatesData?.templates || templatesData || []

  const getReviewDraft = (rev: any) =>
    reviewEdits[rev._id] || {
      employeeSelfUpdate: rev.employeeSelfUpdate || '',
      managerAssessment: rev.managerAssessment || '',
      hrNotes: rev.hrNotes || '',
      overallStatus: rev.overallStatus || 'ON_TRACK',
    }

  const setReviewField = (rev: any, field: string, value: string) => {
    const current = getReviewDraft(rev)
    setReviewEdits({ ...reviewEdits, [rev._id]: { ...current, [field]: value } })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/employees')}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          <span>Back to Employee Tracker</span>
        </button>
        {isHR && (
          <button
            onClick={() => {
              if (window.confirm(`Remove ${emp.name} (${emp.employeeId})? This will delete their probation record, KPIs, and reviews.`)) {
                deleteEmployeeMutation.mutate()
              }
            }}
            disabled={deleteEmployeeMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-sm font-medium"
          >
            <Trash2 size={15} />
            <span>{deleteEmployeeMutation.isPending ? 'Removing...' : 'Remove Employee'}</span>
          </button>
        )}
      </div>

      {/* Profile Header Card */}
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{emp.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.probationStatus)}`}>
                {formatLabel(emp.probationStatus)}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.kpiSetupStatus)}`}>
                KPI: {formatLabel(emp.kpiSetupStatus)}
              </span>
            </div>
            <p className="text-gray-600 mt-1">
              {emp.employeeId} · {emp.role} · {emp.department}
              {emp.team ? ` (${emp.team})` : ''}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Manager: <span className="font-medium text-gray-700">{emp.reportingManager?.name}</span> · HR Owner:{' '}
              <span className="font-medium text-gray-700">{emp.hrOwner?.name}</span>
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-gray-50 p-3 rounded-lg">
            <div>
              <div className="text-xs text-gray-500">Joining Date</div>
              <div className="font-medium">{formatDate(emp.joiningDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Month 1 Due</div>
              <div className="font-medium">{formatDate(emp.month1ReviewDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Month 2 Due</div>
              <div className="font-medium">{formatDate(emp.month2ReviewDate)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Probation End</div>
              <div className="font-medium">{formatDate(emp.actualProbationEndDate || emp.probationEndDate)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-6">
        {[
          { key: 'kpis', label: 'Editable KPI Plan' },
          { key: 'reviews', label: 'Monthly Reviews (M1–M3)' },
          { key: 'decision', label: 'Final Probation Decision' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as any)}
            className={`pb-3 text-sm font-medium border-b-2 transition ${
              activeTab === t.key
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: KPI PLAN */}
      {activeTab === 'kpis' && (
        <div className="space-y-6">
          {!kpiPlan ? (
            <div className="card space-y-4">
              <h2 className="text-lg font-semibold">KPI Setup Pending</h2>
              {isHR ? (
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white min-w-[260px]"
                  >
                    <option value="">Select role KPI template...</option>
                    {templates.map((tpl: any) => (
                      <option key={tpl._id} value={tpl._id}>
                        {tpl.name} ({tpl.role})
                      </option>
                    ))}
                  </select>
                  <button
                    disabled={!selectedTemplateId || triggerMutation.isPending}
                    onClick={() => triggerMutation.mutate()}
                    className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 text-sm font-medium"
                  >
                    {triggerMutation.isPending ? 'Triggering...' : 'Trigger KPI Setup'}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Waiting for HR to assign a role KPI template.</p>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadgeClass(kpiPlan.status)}`}>
                    Plan Status: {kpiPlan.status}
                  </span>
                  {kpiPlan.publishedAt && (
                    <span className="text-xs text-gray-500">Published {formatDate(kpiPlan.publishedAt)}</span>
                  )}
                </div>
                {canManageKPIs && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowAddKPI(true)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium"
                    >
                      <Plus size={16} />
                      <span>Add KPI</span>
                    </button>
                    {kpiPlan.status === 'DRAFT' && (
                      <button
                        onClick={() => publishMutation.mutate(kpiPlan._id)}
                        disabled={publishMutation.isPending}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-sm font-medium"
                      >
                        <Send size={16} />
                        <span>{publishMutation.isPending ? 'Publishing...' : 'Publish 3-Month Plan'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {[1, 2, 3].map((m) => {
                const monthKpis = (kpiPlan.kpis || []).filter((k: any) => k.month === m)
                return (
                  <div key={m} className="card space-y-3">
                    <h3 className="text-lg font-semibold text-gray-900">Month {m} KPIs</h3>
                    {monthKpis.length === 0 ? (
                      <p className="text-sm text-gray-500">No KPIs defined for Month {m}.</p>
                    ) : (
                      <div className="space-y-3">
                        {monthKpis.map((item: any) => (
                          <div key={item._id} className="p-4 rounded-lg border border-gray-200 bg-gray-50/50 space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <span className="text-xs font-semibold uppercase tracking-wide text-primary-600">
                                  {item.focusArea}
                                </span>
                                <h4 className="font-medium text-gray-900">{item.kpi}</h4>
                                <p className="text-xs text-gray-600 mt-0.5">
                                  Measurement: {item.measurement} · Target: <span className="font-medium">{item.target}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <select
                                  value={item.achievementStatus}
                                  onChange={(e) =>
                                    updateKPIItemMutation.mutate({
                                      planId: kpiPlan._id,
                                      kpiItemId: item._id,
                                      payload: { achievementStatus: e.target.value },
                                    })
                                  }
                                  className="text-xs px-2 py-1 border border-gray-300 rounded bg-white"
                                >
                                  <option value="NOT_STARTED">Not Started</option>
                                  <option value="IN_PROGRESS">In Progress</option>
                                  <option value="ACHIEVED">Achieved</option>
                                  <option value="PARTIALLY_ACHIEVED">Partially Achieved</option>
                                  <option value="NOT_ACHIEVED">Not Achieved</option>
                                </select>
                                {canManageKPIs && kpiPlan.status === 'DRAFT' && (
                                  <button
                                    onClick={() =>
                                      customizeMutation.mutate({
                                        planId: kpiPlan._id,
                                        kpis: kpiPlan.kpis.filter((k: any) => k._id !== item._id),
                                      })
                                    }
                                    className="text-red-500 hover:text-red-700 p-1"
                                    title="Remove KPI"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                )}
                              </div>
                            </div>
                            {item.actualOutcome && (
                              <p className="text-xs text-gray-700">
                                <span className="font-medium">Actual outcome:</span> {item.actualOutcome}
                              </p>
                            )}
                            {canManageKPIs && (
                              <div className="flex gap-2 pt-1">
                                <input
                                  type="text"
                                  defaultValue={item.managerFeedback || ''}
                                  placeholder="Add manager feedback and press Enter..."
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      updateKPIItemMutation.mutate({
                                        planId: kpiPlan._id,
                                        kpiItemId: item._id,
                                        payload: { managerFeedback: (e.target as HTMLInputElement).value },
                                      })
                                    }
                                  }}
                                  className="flex-1 text-xs px-2.5 py-1.5 border border-gray-300 rounded bg-white"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}

              {kpiPlan.changeLog?.length > 0 && (
                <div className="card">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Post-Publish Change Log</h3>
                  <ul className="space-y-1 text-xs text-gray-600">
                    {kpiPlan.changeLog.map((c: any, i: number) => (
                      <li key={i}>
                        {formatDate(c.changeDate)} — {c.changes} (Reason: {c.reason})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: MONTHLY REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="space-y-6">
          {reviews.map((rev: any) => {
            const draft = getReviewDraft(rev)
            return (
              <div key={rev._id} className="card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">Month {rev.month} Review</h3>
                    <p className="text-xs text-gray-500">
                      Due: {formatDate(rev.dueDate)}
                      {rev.actualDate ? ` · Completed: ${formatDate(rev.actualDate)}` : ''}
                      {rev.employeeAcknowledged ? ` · Acknowledged by employee` : ''}
                    </p>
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

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Employee Self-Update</label>
                    <textarea
                      rows={3}
                      value={draft.employeeSelfUpdate}
                      onChange={(e) => setReviewField(rev, 'employeeSelfUpdate', e.target.value)}
                      disabled={rev.status === 'COMPLETED'}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
                      placeholder="Employee progress notes..."
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Manager Assessment</label>
                    <textarea
                      rows={3}
                      value={draft.managerAssessment}
                      onChange={(e) => setReviewField(rev, 'managerAssessment', e.target.value)}
                      disabled={rev.status === 'COMPLETED' || !canManageKPIs}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
                      placeholder="Manager assessment..."
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">HR Discussion Notes</label>
                    <textarea
                      rows={3}
                      value={draft.hrNotes}
                      onChange={(e) => setReviewField(rev, 'hrNotes', e.target.value)}
                      disabled={rev.status === 'COMPLETED' || !isHR}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
                      placeholder="HR notes..."
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-3 text-sm">
                    <label className="font-medium text-gray-700">Overall Status:</label>
                    <select
                      value={draft.overallStatus}
                      onChange={(e) => setReviewField(rev, 'overallStatus', e.target.value)}
                      disabled={rev.status === 'COMPLETED' || !canManageKPIs}
                      className="px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-sm"
                    >
                      <option value="ON_TRACK">On Track</option>
                      <option value="NEEDS_ATTENTION">Needs Attention</option>
                      <option value="AT_RISK">At Risk</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    {rev.status !== 'COMPLETED' && (
                      <>
                        <button
                          onClick={() => saveReviewMutation.mutate({ reviewId: rev._id, payload: draft })}
                          className="px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-sm font-medium"
                        >
                          Save Notes
                        </button>
                        {isHR && (
                          <button
                            onClick={() => completeReviewMutation.mutate(rev._id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-sm font-medium"
                          >
                            <CheckCircle size={15} />
                            <span>Mark Complete</span>
                          </button>
                        )}
                      </>
                    )}
                    {rev.status === 'COMPLETED' && isHR && (
                      <button
                        onClick={() => {
                          const reason = window.prompt('Enter reason to reopen this review:')
                          if (reason) reopenReviewMutation.mutate({ reviewId: rev._id, reason })
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-300 text-orange-700 hover:bg-orange-50 text-sm font-medium"
                      >
                        <RotateCcw size={15} />
                        <span>Reopen Review</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* TAB 3: FINAL DECISION */}
      {activeTab === 'decision' && (
        <div className="card space-y-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-primary-600" size={22} />
            <h2 className="text-xl font-semibold">Final Probation Decision</h2>
          </div>

          {emp.finalDecision && (
            <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 text-sm space-y-1">
              <div>
                <span className="font-medium">Recorded Decision:</span>{' '}
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(emp.finalDecision)}`}>
                  {formatLabel(emp.finalDecision)}
                </span>
              </div>
              {emp.finalDecisionDate && <div>Date: {formatDate(emp.finalDecisionDate)}</div>}
              {emp.finalDecisionRemarks && <div>Remarks: {emp.finalDecisionRemarks}</div>}
              {emp.extensionEndDate && <div>Extended Until: {formatDate(emp.extensionEndDate)}</div>}
              {emp.extensionReason && <div>Extension Reason: {emp.extensionReason}</div>}
            </div>
          )}

          {isHR ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                closeProbationMutation.mutate()
              }}
              className="space-y-4 max-w-xl text-sm"
            >
              <div>
                <label className="block font-medium text-gray-700 mb-1">Approved Outcome</label>
                <select
                  value={decisionForm.decision}
                  onChange={(e) => setDecisionForm({ ...decisionForm, decision: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                >
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="EXTENDED">Extended</option>
                  <option value="NOT_CONFIRMED">Not Confirmed</option>
                  <option value="EXITED">Exited</option>
                </select>
              </div>

              {decisionForm.decision === 'EXTENDED' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Revised End Date *</label>
                    <input
                      type="date"
                      required
                      value={decisionForm.extensionEndDate}
                      onChange={(e) => setDecisionForm({ ...decisionForm, extensionEndDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Extension Reason *</label>
                    <input
                      type="text"
                      required
                      value={decisionForm.extensionReason}
                      onChange={(e) => setDecisionForm({ ...decisionForm, extensionReason: e.target.value })}
                      placeholder="Needs additional ramp-up time"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium text-gray-700 mb-1">Remarks</label>
                <textarea
                  rows={3}
                  value={decisionForm.remarks}
                  onChange={(e) => setDecisionForm({ ...decisionForm, remarks: e.target.value })}
                  placeholder="Summary of probation outcome..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={closeProbationMutation.isPending}
                className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 font-medium"
              >
                {closeProbationMutation.isPending ? 'Recording...' : 'Record Final Decision'}
              </button>
            </form>
          ) : (
            <p className="text-sm text-gray-500">
              Only HR can record the final approved probation decision. Managers can submit their recommendation in the Month 3 review notes.
            </p>
          )}
        </div>
      )}

      {/* Add KPI Modal */}
      {showAddKPI && kpiPlan && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-sm">
            <h3 className="text-lg font-bold">Add Custom KPI</h3>
            <div>
              <label className="block font-medium mb-1">Month</label>
              <select
                value={newKPI.month}
                onChange={(e) => setNewKPI({ ...newKPI, month: Number(e.target.value) as 1 | 2 | 3 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
              >
                <option value={1}>Month 1</option>
                <option value={2}>Month 2</option>
                <option value={3}>Month 3</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Focus Area *</label>
              <input
                required
                value={newKPI.focusArea}
                onChange={(e) => setNewKPI({ ...newKPI, focusArea: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">KPI / Deliverable *</label>
              <input
                required
                value={newKPI.kpi}
                onChange={(e) => setNewKPI({ ...newKPI, kpi: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Measurement *</label>
              <input
                required
                value={newKPI.measurement}
                onChange={(e) => setNewKPI({ ...newKPI, measurement: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Target *</label>
              <input
                required
                value={newKPI.target}
                onChange={(e) => setNewKPI({ ...newKPI, target: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            {kpiPlan.status === 'PUBLISHED' && (
              <div>
                <label className="block font-medium mb-1 text-orange-700">Reason for changing published plan *</label>
                <input
                  required
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  className="w-full px-3 py-2 border border-orange-300 rounded-lg"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAddKPI(false)} className="px-4 py-2 border rounded-lg">
                Cancel
              </button>
              <button
                onClick={() =>
                  customizeMutation.mutate({
                    planId: kpiPlan._id,
                    kpis: [...(kpiPlan.kpis || []), { ...newKPI, achievementStatus: 'NOT_STARTED' }],
                    reason: changeReason,
                  })
                }
                className="px-4 py-2 bg-primary-600 text-white rounded-lg"
              >
                Save KPI
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
