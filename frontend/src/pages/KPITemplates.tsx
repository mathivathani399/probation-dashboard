import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Plus, Upload, Trash2, FileSpreadsheet, X } from 'lucide-react'

interface DraftKPI {
  month: 1 | 2 | 3
  focusArea: string
  kpi: string
  measurement: string
  target: string
}

export default function KPITemplates() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '',
    role: '',
    department: '',
    description: '',
    kpis: [{ month: 1 as 1 | 2 | 3, focusArea: '', kpi: '', measurement: '', target: '' }] as DraftKPI[],
  })

  const { data, isLoading } = useQuery({
    queryKey: ['kpi-templates'],
    queryFn: async () => {
      const response = await api.get('/kpi-templates')
      return response.data
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/kpi-templates', form)
      return res.data
    },
    onSuccess: () => {
      toast.success('KPI Template created!')
      setShowModal(false)
      setForm({
        name: '',
        role: '',
        department: '',
        description: '',
        kpis: [{ month: 1, focusArea: '', kpi: '', measurement: '', target: '' }],
      })
      queryClient.invalidateQueries({ queryKey: ['kpi-templates'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to create template'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/kpi-templates/${id}`)
    },
    onSuccess: () => {
      toast.success('Template deactivated')
      queryClient.invalidateQueries({ queryKey: ['kpi-templates'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to delete template'),
  })

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await api.post('/kpi-templates/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setForm((prev) => ({ ...prev, kpis: res.data.kpis }))
      setShowModal(true)
      toast.success(`Imported ${res.data.totalKPIs} KPIs from Excel! Review and save template.`)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to parse Excel file')
    } finally {
      e.target.value = ''
    }
  }

  const templates = data?.templates || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">KPI Template Library</h1>
          <p className="text-gray-600 mt-1">
            Manage role-based Month 1, Month 2, and Month 3 KPI templates or import from Excel.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 cursor-pointer text-sm font-medium">
            <Upload size={16} />
            <span>Import Excel</span>
            <input type="file" accept=".xlsx,.xls" onChange={handleExcelUpload} className="hidden" />
          </label>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-sm font-medium"
          >
            <Plus size={16} />
            <span>New Template</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading templates...</div>
      ) : templates.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">
          No KPI templates yet. Create one manually or import an Excel KPI sheet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {templates.map((tpl: any) => {
            const m1 = tpl.kpis.filter((k: any) => k.month === 1).length
            const m2 = tpl.kpis.filter((k: any) => k.month === 2).length
            const m3 = tpl.kpis.filter((k: any) => k.month === 3).length
            const isExpanded = expandedId === tpl._id

            return (
              <div key={tpl._id} className="card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="text-primary-600" size={20} />
                      <h2 className="text-lg font-semibold text-gray-900">{tpl.name}</h2>
                      <span className="px-2 py-0.5 rounded-full text-xs bg-primary-50 text-primary-700 font-medium">
                        v{tpl.version}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      Role: <span className="font-medium">{tpl.role}</span>
                      {tpl.department ? ` · Department: ${tpl.department}` : ''}
                    </p>
                    {tpl.description && <p className="text-xs text-gray-500 mt-1">{tpl.description}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5 text-xs">
                      <span className="px-2 py-1 rounded bg-gray-100">M1: {m1}</span>
                      <span className="px-2 py-1 rounded bg-gray-100">M2: {m2}</span>
                      <span className="px-2 py-1 rounded bg-gray-100">M3: {m3}</span>
                    </div>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : tpl._id)}
                      className="text-sm font-medium text-primary-600 hover:text-primary-700"
                    >
                      {isExpanded ? 'Hide KPIs' : 'View KPIs'}
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(tpl._id)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Deactivate template"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="overflow-x-auto border-t border-gray-100 pt-3">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-gray-500 border-b">
                          <th className="py-2 px-2">Month</th>
                          <th className="py-2 px-2">Focus Area</th>
                          <th className="py-2 px-2">KPI / Deliverable</th>
                          <th className="py-2 px-2">Measurement</th>
                          <th className="py-2 px-2">Target</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {tpl.kpis.map((k: any, idx: number) => (
                          <tr key={idx}>
                            <td className="py-2 px-2 font-medium">Month {k.month}</td>
                            <td className="py-2 px-2">{k.focusArea}</td>
                            <td className="py-2 px-2">{k.kpi}</td>
                            <td className="py-2 px-2 text-gray-600">{k.measurement}</td>
                            <td className="py-2 px-2 font-medium">{k.target}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Import Template Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full p-6 my-8 space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Create KPI Template</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createMutation.mutate()
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">Template Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Customer Success - Standard"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Role *</label>
                  <input
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Customer Success Executive"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Department</label>
                  <input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Customer Success"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-medium">KPIs (Month 1, 2, 3)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        kpis: [...form.kpis, { month: 1, focusArea: '', kpi: '', measurement: '', target: '' }],
                      })
                    }
                    className="text-xs text-primary-600 font-medium hover:underline"
                  >
                    + Add KPI Row
                  </button>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {form.kpis.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded">
                      <select
                        value={row.month}
                        onChange={(e) => {
                          const next = [...form.kpis]
                          next[idx].month = Number(e.target.value) as 1 | 2 | 3
                          setForm({ ...form, kpis: next })
                        }}
                        className="col-span-2 px-2 py-1.5 border rounded bg-white text-xs"
                      >
                        <option value={1}>M1</option>
                        <option value={2}>M2</option>
                        <option value={3}>M3</option>
                      </select>
                      <input
                        required
                        placeholder="Focus Area"
                        value={row.focusArea}
                        onChange={(e) => {
                          const next = [...form.kpis]
                          next[idx].focusArea = e.target.value
                          setForm({ ...form, kpis: next })
                        }}
                        className="col-span-2 px-2 py-1.5 border rounded text-xs"
                      />
                      <input
                        required
                        placeholder="KPI / Deliverable"
                        value={row.kpi}
                        onChange={(e) => {
                          const next = [...form.kpis]
                          next[idx].kpi = e.target.value
                          setForm({ ...form, kpis: next })
                        }}
                        className="col-span-3 px-2 py-1.5 border rounded text-xs"
                      />
                      <input
                        required
                        placeholder="Measurement"
                        value={row.measurement}
                        onChange={(e) => {
                          const next = [...form.kpis]
                          next[idx].measurement = e.target.value
                          setForm({ ...form, kpis: next })
                        }}
                        className="col-span-2 px-2 py-1.5 border rounded text-xs"
                      />
                      <input
                        required
                        placeholder="Target"
                        value={row.target}
                        onChange={(e) => {
                          const next = [...form.kpis]
                          next[idx].target = e.target.value
                          setForm({ ...form, kpis: next })
                        }}
                        className="col-span-2 px-2 py-1.5 border rounded text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, kpis: form.kpis.filter((_, i) => i !== idx) })
                        }
                        className="col-span-1 text-red-500 hover:text-red-700 flex justify-center"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg"
                >
                  {createMutation.isPending ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
