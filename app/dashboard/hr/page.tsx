'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Users, 
  LogOut,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  UserCheck,
  FileText,
  MessageSquare,
  AlertCircle,
  TrendingUp,
  UserPlus,
  List
} from 'lucide-react'
import { NotificationCenter } from '@/components/notification-center'
import { AIChatbox } from '@/components/ai-chatbox'

interface PendingUser {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
}

interface LeaveRequest {
  id: string
  leaveType: string
  startDate: string
  endDate: string
  days: number
  reason: string
  status: string
  user: {
    id: string
    name: string
    email: string
    employee?: {
      department: string
      designation: string
    }
  }
  createdAt: string
}

interface EmployeeRecord {
  id: string
  employeeId: string
  department: string
  designation: string
  joinDate: string
  user: {
    id: string
    name: string
    email: string
  }
}

interface EmployeeSummary {
  totalEmployees: number
  departments: string[]
}

interface MeetingRecord {
  id: string
  title: string
  content: string
  date: string
  attendees: string
}

interface MeetingFormState {
  title: string
  date: string
  attendees: string
  duration: number
  notes: string
}

const toDateTimeLocal = (value: string) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (num: number) => num.toString().padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function HRDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([])
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'approvals' | 'leaves' | 'employees' | 'assistant'>('overview')
  const [loading, setLoading] = useState(false)
  const [employeeSummary, setEmployeeSummary] = useState<EmployeeSummary>({ totalEmployees: 0, departments: [] })
  const [employeeList, setEmployeeList] = useState<EmployeeRecord[]>([])
  const [employeeTable, setEmployeeTable] = useState<EmployeeRecord[]>([])
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [employeeDepartment, setEmployeeDepartment] = useState<string>('ALL')
  const [employeeLoading, setEmployeeLoading] = useState(false)
  const [meetings, setMeetings] = useState<MeetingRecord[]>([])
  const [meetingPrompt, setMeetingPrompt] = useState('')
  const [meetingForm, setMeetingForm] = useState<MeetingFormState>({ title: '', date: '', attendees: '', duration: 60, notes: '' })
  const [meetingParsing, setMeetingParsing] = useState(false)
  const [meetingScheduling, setMeetingScheduling] = useState(false)
  const [meetingStatusMessage, setMeetingStatusMessage] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && session?.user?.role !== 'HR') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  useEffect(() => {
    if (session?.user?.role === 'HR') {
      fetchPendingUsers()
      fetchLeaveRequests()
      fetchEmployeesSnapshot()
      fetchMeetings()
    }
  }, [session])

  const fetchPendingUsers = async () => {
    try {
      const response = await fetch('/api/hr/approvals')
      if (response.ok) {
        const data = await response.json()
        setPendingUsers(data.pendingUsers || [])
        console.log('📋 Pending users fetched:', data.pendingUsers?.length || 0)
      } else {
        console.error('Failed to fetch pending users:', response.status)
      }
    } catch (error) {
      console.error('Error fetching pending users:', error)
    }
  }

  const fetchLeaveRequests = async () => {
    try {
      const response = await fetch('/api/hr/leave-requests?status=PENDING')
      if (response.ok) {
        const data = await response.json()
        setLeaveRequests(data.leaveRequests || [])
        console.log('📋 Pending leave requests fetched:', data.leaveRequests?.length || 0)
      } else {
        console.error('Failed to fetch leave requests:', response.status)
      }
    } catch (error) {
      console.error('Error fetching leave requests:', error)
    }
  }

  const fetchEmployeesSnapshot = async () => {
    setEmployeeLoading(true)
    try {
      const response = await fetch('/api/hr/employees')
      if (response.ok) {
        const data = await response.json()
        setEmployeeSummary({
          totalEmployees: data.totalEmployees || 0,
          departments: data.departments || [],
        })
        const records: EmployeeRecord[] = data.employees || []
        setEmployeeList(records.slice(0, 5))
        setEmployeeTable(records)
      }
    } catch (error) {
      console.error('Error fetching employees:', error)
    } finally {
      setEmployeeLoading(false)
    }
  }

  const fetchMeetings = async () => {
    try {
      const response = await fetch('/api/hr/meetings-ai')
      if (response.ok) {
        const data = await response.json()
        setMeetings(data.meetings || [])
      }
    } catch (error) {
      console.error('Error fetching meetings:', error)
    }
  }

  const handleMeetingParse = async () => {
    if (!meetingPrompt.trim()) {
      setMeetingStatusMessage('Enter a meeting request for the AI to parse')
      return
    }

    setMeetingParsing(true)
    setMeetingStatusMessage(null)
    try {
      const response = await fetch('/api/hr/meetings-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'parse_natural_language',
          userInput: meetingPrompt,
        }),
      })
      const data = await response.json()
      if (response.ok) {
        const parsed = data.parsedData || {}
        setMeetingForm({
          title: parsed.title || '',
          date: parsed.date ? toDateTimeLocal(parsed.date) : '',
          attendees: Array.isArray(parsed.attendees) ? parsed.attendees.join(', ') : '',
          duration: parsed.duration || 60,
          notes: parsed.notes || '',
        })
        setMeetingStatusMessage('AI suggestion applied. Review and schedule the meeting.')
      } else {
        setMeetingStatusMessage(data.error || 'Unable to parse meeting request')
      }
    } catch (error) {
      console.error('Error parsing meeting request:', error)
      setMeetingStatusMessage('Unable to parse meeting request')
    } finally {
      setMeetingParsing(false)
    }
  }

  const handleScheduleMeeting = async () => {
    if (!meetingForm.title || !meetingForm.date) {
      setMeetingStatusMessage('Meeting title and date are required')
      return
    }

    const meetingDate = new Date(meetingForm.date)
    if (Number.isNaN(meetingDate.getTime())) {
      setMeetingStatusMessage('Please provide a valid date/time')
      return
    }

    setMeetingScheduling(true)
    setMeetingStatusMessage(null)

    try {
      const response = await fetch('/api/hr/meetings-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          meetingData: {
            title: meetingForm.title,
            date: meetingDate.toISOString(),
            attendees: meetingForm.attendees
              .split(',')
              .map((attendee) => attendee.trim())
              .filter(Boolean),
            duration: meetingForm.duration,
            notes: meetingForm.notes,
          },
        }),
      })
      const data = await response.json()
      if (response.ok) {
        setMeetingPrompt('')
        setMeetingForm({ title: '', date: '', attendees: '', duration: 60, notes: '' })
        setMeetingStatusMessage('Meeting scheduled and notifications sent to attendees.')
        fetchMeetings()
      } else {
        setMeetingStatusMessage(data.error || 'Failed to schedule meeting')
      }
    } catch (error) {
      console.error('Error scheduling meeting:', error)
      setMeetingStatusMessage('Failed to schedule meeting')
    } finally {
      setMeetingScheduling(false)
    }
  }

  const handleUserApproval = async (userId: string, action: 'APPROVE' | 'REJECT', reason?: string) => {
    setLoading(true)
    try {
      const response = await fetch('/api/hr/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action, rejectionReason: reason })
      })
      
      if (response.ok) {
        await Promise.all([fetchPendingUsers(), fetchEmployeesSnapshot()])
        alert(`User ${action === 'APPROVE' ? 'approved' : 'rejected'} successfully!`)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to process approval')
      }
    } catch (error) {
      console.error('Error approving user:', error)
      alert('Failed to process approval')
    } finally {
      setLoading(false)
    }
  }

  const handleLeaveApproval = async (leaveRequestId: string, action: 'APPROVE' | 'REJECT', reason?: string) => {
    setLoading(true)
    try {
      const response = await fetch('/api/hr/leave-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leaveRequestId, action, rejectionReason: reason })
      })
      
      if (response.ok) {
        fetchLeaveRequests()
        alert(`Leave request ${action === 'APPROVE' ? 'approved' : 'rejected'} successfully!`)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to process leave request')
      }
    } catch (error) {
      console.error('Error approving leave:', error)
      alert('Failed to process leave request')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading HR Dashboard...</p>
        </div>
      </div>
    )
  }

  if (!session || session.user?.role !== 'HR') {
    return null
  }

  const pendingCount = pendingUsers.length
  const leavePendingCount = leaveRequests.length
  const totalEmployees = employeeSummary.totalEmployees

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Users className="h-6 w-6 text-primary-600 mr-2" />
              <h1 className="text-2xl font-bold text-primary-600">HR Management Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <NotificationCenter />
              <div className="flex items-center space-x-2">
                <UserCheck className="h-5 w-5 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {session.user?.name} (HR)
                </span>
              </div>
              <button
                onClick={() => signOut()}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <LogOut className="h-5 w-5 mr-1" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-1">Pending User Approvals</p>
                <p className="text-3xl font-bold">{pendingCount}</p>
              </div>
              <UserPlus className="h-12 w-12 text-blue-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm mb-1">Pending Leave Requests</p>
                <p className="text-3xl font-bold">{leavePendingCount}</p>
              </div>
              <Calendar className="h-12 w-12 text-orange-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card bg-gradient-to-br from-green-500 to-green-600 text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm mb-1">Total Employees</p>
                <p className="text-3xl font-bold">
                  {employeeLoading ? '…' : totalEmployees}
                </p>
                <p className="text-green-100 text-xs mt-1">
                  Departments: {employeeSummary.departments.length}
                </p>
              </div>
              <Users className="h-12 w-12 text-green-200" />
            </div>
          </motion.div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-1 bg-white rounded-lg p-1 shadow-sm">
              {[
              { id: 'overview', label: 'Overview', icon: TrendingUp },
              { id: 'approvals', label: `User Approvals (${pendingCount})`, icon: UserCheck },
              { id: 'leaves', label: `Leave Requests (${leavePendingCount})`, icon: Calendar },
              { id: 'employees', label: 'Employee Directory', icon: List },
              { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 flex items-center justify-center px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <tab.icon className="h-5 w-5 mr-2" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <button
                  onClick={() => setActiveTab('approvals')}
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-left"
                >
                  <UserCheck className="h-6 w-6 text-primary-600 mb-2" />
                  <h4 className="font-medium text-gray-900">Review User Approvals</h4>
                  <p className="text-sm text-gray-600 mt-1">{pendingCount} pending approval</p>
                </button>
                <button
                  onClick={() => setActiveTab('leaves')}
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-left"
                >
                  <Calendar className="h-6 w-6 text-primary-600 mb-2" />
                  <h4 className="font-medium text-gray-900">Review Leave Requests</h4>
                  <p className="text-sm text-gray-600 mt-1">{leavePendingCount} pending requests</p>
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Employee Snapshot</h3>
                  <span className="text-sm text-gray-500">
                    Showing {employeeList.length} of {totalEmployees}
                  </span>
                </div>
                {employeeLoading ? (
                  <p className="text-gray-500">Loading employees...</p>
                ) : employeeList.length > 0 ? (
                  <ul className="space-y-4">
                    {employeeList.map((employee) => (
                      <li key={employee.id} className="p-3 rounded-lg border border-gray-100">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {employee.user.name}{' '}
                              <span className="text-xs text-gray-500">({employee.employeeId})</span>
                            </p>
                            <p className="text-sm text-gray-600">
                              {employee.department} • {employee.designation}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              Joined {new Date(employee.joinDate).toLocaleDateString()}
                            </p>
                          </div>
                          <p className="text-xs text-gray-500">{employee.user.email}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-500">Approved employees will appear here.</p>
                )}
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Meeting Scheduler</h3>
                <label className="block text-sm text-gray-600 mb-2">Describe the meeting</label>
                <textarea
                  value={meetingPrompt}
                  onChange={(e) => setMeetingPrompt(e.target.value)}
                  rows={3}
                  placeholder="e.g. Schedule a sync with product and design tomorrow at 3pm"
                  className="input-field min-h-[90px]"
                />
                <div className="flex flex-wrap gap-2 mt-3">
                  <button
                    type="button"
                    onClick={handleMeetingParse}
                    disabled={meetingParsing}
                    className="btn-secondary px-4 py-2 flex items-center disabled:opacity-60"
                  >
                    {meetingParsing ? 'Understanding...' : 'Let AI Fill Details'}
                  </button>
                  <button
                    type="button"
                    onClick={handleScheduleMeeting}
                    disabled={meetingScheduling}
                    className="btn-primary px-4 py-2 flex items-center disabled:opacity-60"
                  >
                    {meetingScheduling ? 'Scheduling...' : 'Schedule & Notify'}
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Title</label>
                    <input
                      value={meetingForm.title}
                      onChange={(e) =>
                        setMeetingForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      className="input-field"
                      placeholder="Meeting title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Date & Time</label>
                    <input
                      type="datetime-local"
                      value={meetingForm.date}
                      onChange={(e) =>
                        setMeetingForm((prev) => ({ ...prev, date: e.target.value }))
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Attendees (emails)</label>
                    <input
                      value={meetingForm.attendees}
                      onChange={(e) =>
                        setMeetingForm((prev) => ({ ...prev, attendees: e.target.value }))
                      }
                      className="input-field"
                      placeholder="jane@org.com, sam@org.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Duration (minutes)</label>
                    <input
                      type="number"
                      min={15}
                      value={meetingForm.duration}
                      onChange={(e) =>
                        setMeetingForm((prev) => ({ ...prev, duration: Number(e.target.value) }))
                      }
                      className="input-field"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-600 mb-1">Notes / Agenda</label>
                    <textarea
                      value={meetingForm.notes}
                      onChange={(e) =>
                        setMeetingForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      rows={3}
                      className="input-field"
                      placeholder="Context, agenda, files, etc."
                    />
                  </div>
                </div>
                {meetingStatusMessage && (
                  <p className="text-sm text-primary-600 mt-3">{meetingStatusMessage}</p>
                )}
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Upcoming Meetings</h3>
                <span className="text-sm text-gray-500">
                  {meetings.length ? `${Math.min(meetings.length, 5)} shown` : 'No meetings'}
                </span>
              </div>
              {meetings.length > 0 ? (
                <ul className="space-y-4">
                  {meetings.slice(0, 5).map((meeting) => {
                    const attendeeCount = meeting.attendees
                      ? meeting.attendees
                          .split(',')
                          .map((a) => a.trim())
                          .filter(Boolean).length
                      : 0

                    return (
                      <li key={meeting.id} className="p-4 rounded-lg border border-gray-100">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-gray-900">{meeting.title}</p>
                            <p className="text-sm text-gray-600">
                              {new Date(meeting.date).toLocaleString()}
                            </p>
                            {attendeeCount > 0 && (
                              <p className="text-xs text-gray-500 mt-1">
                                {attendeeCount} attendee{attendeeCount > 1 ? 's' : ''}
                              </p>
                            )}
                          </div>
                        </div>
                        {meeting.content && (
                          <p className="text-sm text-gray-600 mt-2 line-clamp-2">{meeting.content}</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-gray-500">No meetings scheduled yet.</p>
              )}
            </div>
          </motion.div>
        )}

        {/* User Approvals Tab */}
        {activeTab === 'approvals' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {pendingUsers.length > 0 ? (
              pendingUsers.map((user) => (
                <div key={user.id} className="card">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <Users className="h-5 w-5 text-primary-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">{user.name}</h4>
                          <p className="text-sm text-gray-600">{user.email}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Role: {user.role} • Registered: {new Date(user.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleUserApproval(user.id, 'APPROVE')}
                        disabled={loading}
                        className="btn-primary text-sm px-4 py-2 flex items-center"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Rejection reason (optional):')
                          if (reason !== null) {
                            handleUserApproval(user.id, 'REJECT', reason)
                          }
                        }}
                        disabled={loading}
                        className="btn-secondary text-sm px-4 py-2 flex items-center bg-red-500 hover:bg-red-600 text-white"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="card text-center py-12">
                <UserCheck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No pending user approvals</p>
              </div>
            )}
          </motion.div>
        )}

        {/* Leave Requests Tab */}
        {activeTab === 'leaves' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {leaveRequests.length > 0 ? (
              leaveRequests.map((request) => (
                <div key={request.id} className="card">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-orange-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">{request.user.name}</h4>
                          <p className="text-sm text-gray-600">{request.user.email}</p>
                          {request.user.employee && (
                            <p className="text-xs text-gray-500">
                              {request.user.employee.department} • {request.user.employee.designation}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="ml-13 space-y-2">
                        <div className="flex items-center space-x-4 text-sm">
                          <span className="text-gray-600">Leave Type:</span>
                          <span className="font-medium">{request.leaveType}</span>
                        </div>
                        <div className="flex items-center space-x-4 text-sm">
                          <span className="text-gray-600">Duration:</span>
                          <span className="font-medium">
                            {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()}
                          </span>
                          <span className="text-gray-500">({request.days} days)</span>
                        </div>
                        <div className="flex items-center space-x-4 text-sm">
                          <span className="text-gray-600">Reason:</span>
                          <span className="font-medium">{request.reason}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          Requested: {new Date(request.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-2 ml-4">
                      <button
                        onClick={() => handleLeaveApproval(request.id, 'APPROVE')}
                        disabled={loading}
                        className="btn-primary text-sm px-4 py-2 flex items-center whitespace-nowrap"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Rejection reason (optional):')
                          if (reason !== null) {
                            handleLeaveApproval(request.id, 'REJECT', reason)
                          }
                        }}
                        disabled={loading}
                        className="btn-secondary text-sm px-4 py-2 flex items-center bg-red-500 hover:bg-red-600 text-white whitespace-nowrap"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="card text-center py-12">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No pending leave requests</p>
              </div>
            )}
          </motion.div>
        )}

        {/* Employee Directory Tab */}
        {activeTab === 'employees' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="card">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Employee Directory</h3>
                  <p className="text-sm text-gray-500">
                    {employeeSummary.totalEmployees} employees • {employeeSummary.departments.length} departments
                  </p>
                </div>
                <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
                  <input
                    type="text"
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                    placeholder="Search by name, email, or ID"
                    className="input-field md:w-64"
                  />
                  <select
                    value={employeeDepartment}
                    onChange={(e) => setEmployeeDepartment(e.target.value)}
                    className="input-field md:w-56"
                  >
                    <option value="ALL">All Departments</option>
                    {employeeSummary.departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept || 'Unassigned'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employee No.
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Department
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Designation
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Join Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {employeeLoading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-sm text-gray-500">
                          Loading employees...
                        </td>
                      </tr>
                    ) : (
                      employeeTable
                        .filter((employee) => {
                          const searchQuery = employeeSearch.trim().toLowerCase()
                          const matchesSearch =
                            searchQuery.length === 0 ||
                            [employee.user.name, employee.user.email, employee.employeeId]
                              .filter(Boolean)
                              .some((field) => field?.toLowerCase().includes(searchQuery))
                          const matchesDepartment =
                            employeeDepartment === 'ALL' ||
                            (employee.department || '').toLowerCase() === employeeDepartment.toLowerCase()
                          return matchesSearch && matchesDepartment
                        })
                        .map((employee) => (
                          <tr key={employee.id}>
                            <td className="px-4 py-3 text-sm text-gray-900 font-semibold">{employee.employeeId}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{employee.user.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{employee.department}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{employee.designation}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {new Date(employee.joinDate).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-sm text-primary-600">{employee.user.email}</td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
                {!employeeLoading && employeeTable.length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-6">No employees found.</p>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'assistant' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="card p-0 overflow-hidden">
              <AIChatbox
                userId={session.user?.id || ''}
                userRole="HR"
                className="h-[600px]"
              />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}

