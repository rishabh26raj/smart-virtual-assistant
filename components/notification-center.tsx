'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'

interface NotificationRecord {
  id: string
  title: string
  message: string
  type: string
  createdAt: string
  isRead?: boolean
  sender?: {
    name?: string | null
    email?: string | null
  }
}

interface NotificationResponse {
  notifications: NotificationRecord[]
  unreadCount: number
}

interface NotificationCenterProps {
  pollIntervalMs?: number
  align?: 'left' | 'right'
}

export function NotificationCenter({ pollIntervalMs = 45000, align = 'right' }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/notifications?limit=10')
      if (response.ok) {
        const data: NotificationResponse = await response.json()
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      }
    } catch (error) {
      console.error('Failed to load notifications', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const markAllAsRead = useCallback(async () => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_all_read' })
      })
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch (error) {
      console.error('Failed to mark notifications as read', error)
    }
  }, [])

  // Initial load + polling
  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, pollIntervalMs)
    return () => clearInterval(interval)
  }, [fetchNotifications, pollIntervalMs])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    } else {
      document.removeEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const toggleOpen = () => {
    setIsOpen((prev) => !prev)
    if (!isOpen && unreadCount > 0) {
      markAllAsRead()
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={toggleOpen}
        className="relative flex items-center justify-center h-10 w-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5 text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-5 min-w-[20px] rounded-full bg-primary-600 text-white text-xs flex items-center justify-center px-1">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className={`absolute mt-2 w-80 max-w-[320px] rounded-lg bg-white shadow-xl border border-gray-200 z-50 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">Notifications</p>
              <p className="text-xs text-gray-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'Up to date'}
              </p>
            </div>
            <button
              type="button"
              onClick={markAllAsRead}
              className="text-xs text-primary-600 hover:text-primary-700 flex items-center space-x-1"
            >
              <CheckCheck className="h-4 w-4" />
              <span>Mark all</span>
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
            {isLoading ? (
              <div className="p-4 text-sm text-gray-500">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-sm text-gray-500">No recent notifications.</div>
            ) : (
              notifications.map((notification) => (
                <div key={notification.id} className="p-4">
                  <p className="text-sm font-medium text-gray-900">
                    {notification.title || 'Notification'}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                  <div className="text-xs text-gray-400 mt-2 flex justify-between">
                    <span>
                      {notification.sender?.name || notification.sender?.email || 'System'}
                    </span>
                    <span>{new Date(notification.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

