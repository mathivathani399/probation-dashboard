import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Bell, CheckCheck } from 'lucide-react'
import { formatDate } from '../utils/badges'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [unreadOnly, setUnreadOnly] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', unreadOnly],
    queryFn: async () => {
      const response = await api.get('/notifications/my', {
        params: { unreadOnly: unreadOnly ? 'true' : 'false' },
      })
      return response.data
    },
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/notifications/${id}/read`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllMutation = useMutation({
    mutationFn: async () => {
      await api.post('/notifications/mark-all-read')
    },
    onSuccess: () => {
      toast.success('All notifications marked as read')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const notifications = data?.notifications || []
  const unreadCount = data?.unreadCount || 0

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600 mt-1">{unreadCount} unread notification(s)</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="rounded"
            />
            <span>Unread only</span>
          </label>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllMutation.mutate()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium"
            >
              <CheckCheck size={16} />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">
          <Bell className="mx-auto mb-2 text-gray-400" size={28} />
          <p>No notifications to display.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n: any) => (
            <div
              key={n._id}
              onClick={() => {
                if (!n.read) markReadMutation.mutate(n._id)
                if (n.actionUrl) navigate(n.actionUrl)
              }}
              className={`card cursor-pointer transition hover:shadow-md flex items-start justify-between gap-4 ${
                !n.read ? 'border-l-4 border-l-primary-600 bg-primary-50/30' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">{n.title}</span>
                  {!n.read && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-primary-100 text-primary-700 font-medium">
                      New
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-600">{n.message}</p>
                <p className="text-xs text-gray-400">{formatDate(n.createdAt)}</p>
              </div>
              {!n.read && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    markReadMutation.mutate(n._id)
                  }}
                  className="text-xs text-primary-600 hover:underline whitespace-nowrap"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
