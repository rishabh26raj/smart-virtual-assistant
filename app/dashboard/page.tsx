'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Users, 
  Zap, 
  Shield, 
  LogOut,
  Calendar,
  Clock,
  FileText,
  BarChart3,
  Bell,
  MessageSquare,
  Plus,
  CheckCircle,
  AlertCircle,
  DollarSign,
  User,
  Settings
} from 'lucide-react'
import { NotificationCenter } from '@/components/notification-center'
import { ProfileCompletionModal } from '@/components/profile-completion-modal'
import { AIChatbox } from '@/components/ai-chatbox'

interface HRData {
  leaveBalance: {
    annualLeave: number
    sickLeave: number
    personalLeave: number
    usedAnnual: number
    usedSick: number
    usedPersonal: number
  }
  salaryDetails: {
    basicSalary: number
    allowances: number
    deductions: number
    netSalary: number
    currency: string
  }
  policies: Array<{
    id: string
    title: string
    content: string
    createdAt: string
  }>
}

interface ProductivityData {
  tasks: Array<{
    id: string
    title: string
    description: string
    completed: boolean
    priority: string
    dueDate: string
    createdAt: string
  }>
  reminders: Array<{
    id: string
    title: string
    message: string
    remindAt: string
    isActive: boolean
  }>
  meetings: Array<{
    id: string
    title: string
    content: string
    date: string
    attendees: string[]
  }>
}

interface Document {
  id: string
  title: string
  content: string
  category: string
  accessLevel: string
  isPublic: boolean
  createdAt: string
  user: {
    name: string
    email: string
  }
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'hr' | 'productivity' | 'secure' | 'assistant' | 'leave'>('hr')
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'ANNUAL',
    startDate: '',
    endDate: '',
    reason: ''
  })
  const [myLeaveRequests, setMyLeaveRequests] = useState<any[]>([])
  const [hrData, setHrData] = useState<HRData | null>(null)
  const [productivityData, setProductivityData] = useState<ProductivityData | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [openDoc, setOpenDoc] = useState<Document | null>(null)
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM' })
  const [newReminder, setNewReminder] = useState({ title: '', message: '', remindAt: '' })
  const [newMeeting, setNewMeeting] = useState({ title: '', content: '', date: '', attendees: '' })
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [profileData, setProfileData] = useState<any>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && session?.user?.role === 'HR') {
      // Redirect HR users to HR dashboard
      router.push('/dashboard/hr')
    }
  }, [status, session, router])

  const checkProfileCompletion = async () => {
    if (!session || session.user?.role === 'HR') return
    
    try {
      const response = await fetch('/api/employee/profile')
      if (response.ok) {
        const data = await response.json()
        const profile = data.profile
        
        // Check if profile needs completion (has default/minimal data)
        // Profile needs completion if it has default values from approval
        const needsCompletion = 
          (!profile.bio || profile.bio.trim() === '') &&
          (!profile.phoneNumber || profile.phoneNumber.trim() === '') &&
          (!profile.location || profile.location.trim() === '') &&
          (!profile.profilePicture || profile.profilePicture.trim() === '') &&
          (profile.department === 'General' || !profile.department || profile.department.trim() === '') &&
          (profile.designation === 'Associate' || !profile.designation || profile.designation.trim() === '')
        
        if (needsCompletion) {
          setProfileData({
            name: profile.user.name,
            email: profile.user.email,
            department: profile.department || '',
            designation: profile.designation || '',
          })
          setShowProfileModal(true)
        }
      } else if (response.status === 404) {
        // Profile doesn't exist yet - shouldn't happen for approved users, but handle it
        console.warn('Profile not found for approved user')
      }
    } catch (error) {
      console.error('Error checking profile:', error)
    }
  }

  const fetchMyLeaveRequests = async () => {
    try {
      const response = await fetch('/api/leave/request')
      if (response.ok) {
        const data = await response.json()
        setMyLeaveRequests(data.leaveRequests || [])
      }
    } catch (error) {
      console.error('Error fetching leave requests:', error)
    }
  }

  const submitLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/leave/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leaveForm)
      })
      const data = await response.json()
      if (response.ok) {
        alert('Leave request submitted successfully! Waiting for HR approval.')
        setLeaveForm({ leaveType: 'ANNUAL', startDate: '', endDate: '', reason: '' })
        fetchMyLeaveRequests()
      } else {
        alert(data.error || 'Failed to submit leave request')
      }
    } catch (error) {
      console.error('Error submitting leave request:', error)
      alert('Failed to submit leave request')
    }
  }

  const fetchHRData = async () => {
    try {
      const response = await fetch('/api/hr')
      if (response.ok) {
        const data = await response.json()
        setHrData(data)
        console.log('✅ HR data loaded:', {
          hasLeaveBalance: !!data.leaveBalance,
          hasSalaryDetails: !!data.salaryDetails,
        })
      } else {
        console.error('Failed to fetch HR data:', response.status)
        setHrData(null)
      }
    } catch (error) {
      console.error('Error fetching HR data:', error)
      setHrData(null)
    }
  }

  const fetchProductivityData = async () => {
    try {
      const response = await fetch('/api/productivity')
      const data = await response.json()
      setProductivityData(data)
    } catch (error) {
      console.error('Error fetching productivity data:', error)
    }
  }

  const fetchDocuments = async () => {
    try {
      const response = await fetch('/api/secure')
      const data = await response.json()
      setDocuments(data)
    } catch (error) {
      console.error('Error fetching documents:', error)
    }
  }


  const createTask = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await fetch('/api/productivity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'create_task',
          data: newTask
        })
      })
      setNewTask({ title: '', description: '', priority: 'MEDIUM' })
      fetchProductivityData()
    } catch (error) {
      console.error('Error creating task:', error)
    }
  }

  const createReminder = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await fetch('/api/productivity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'create_reminder',
          data: newReminder
        })
      })
      setNewReminder({ title: '', message: '', remindAt: '' })
      fetchProductivityData()
    } catch (error) {
      console.error('Error creating reminder:', error)
    }
  }

  const createMeeting = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await fetch('/api/productivity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'create_meeting',
          data: {
            ...newMeeting,
            attendees: newMeeting.attendees
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          }
        })
      })
      setNewMeeting({ title: '', content: '', date: '', attendees: '' })
      fetchProductivityData()
    } catch (error) {
      console.error('Error creating meeting:', error)
    }
  }

  const toggleTask = async (taskId: string, completed: boolean) => {
    try {
      await fetch('/api/productivity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'update_task',
          data: { taskId, completed }
        })
      })
      fetchProductivityData()
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  const handleProfileComplete = () => {
    setShowProfileModal(false)
    // Refresh data
    if (session && session.user?.role !== 'HR') {
      fetchHRData()
      checkProfileCompletion()
    }
  }

  return (
    <div className="min-h-screen gradient-bg">
      <ProfileCompletionModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onComplete={handleProfileComplete}
        initialData={profileData}
      />
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-600">
                Smart Assistant Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <NotificationCenter />
              <div className="flex items-center space-x-2">
                <User className="h-5 w-5 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {session.user?.name} ({session.user?.role})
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
        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-1 bg-white rounded-lg p-1 shadow-sm">
            {[
              { id: 'hr', label: 'HR Support', icon: Users },
              { id: 'leave', label: 'Leave Requests', icon: Calendar },
              { id: 'productivity', label: 'Productivity', icon: Zap },
              { id: 'secure', label: 'Secure Access', icon: Shield },
              { id: 'assistant', label: 'AI Assistant', icon: MessageSquare }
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

        {/* HR Support Tab */}
        {activeTab === 'hr' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="grid md:grid-cols-3 gap-6">
              {/* Leave Balance */}
              <div className="card">
                <div className="flex items-center mb-4">
                  <Calendar className="h-6 w-6 text-primary-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Leave Balance</h3>
                </div>
                {hrData?.leaveBalance ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Annual Leave</span>
                      <span className="font-medium">
                        {hrData.leaveBalance.annualLeave - hrData.leaveBalance.usedAnnual} / {hrData.leaveBalance.annualLeave}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sick Leave</span>
                      <span className="font-medium">
                        {hrData.leaveBalance.sickLeave - hrData.leaveBalance.usedSick} / {hrData.leaveBalance.sickLeave}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Personal Leave</span>
                      <span className="font-medium">
                        {hrData.leaveBalance.personalLeave - hrData.leaveBalance.usedPersonal} / {hrData.leaveBalance.personalLeave}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">Loading leave data...</p>
                )}
              </div>

              {/* Salary Details */}
              <div className="card">
                <div className="flex items-center mb-4">
                  <DollarSign className="h-6 w-6 text-green-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Salary Details</h3>
                </div>
                {hrData?.salaryDetails ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Basic Salary</span>
                      <span className="font-medium">₹{hrData.salaryDetails.basicSalary.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Allowances</span>
                      <span className="font-medium">₹{hrData.salaryDetails.allowances.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Deductions</span>
                      <span className="font-medium text-red-600">-₹{hrData.salaryDetails.deductions.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between border-t pt-3">
                      <span className="text-gray-900 font-semibold">Net Salary</span>
                      <span className="font-bold text-green-600">₹{hrData.salaryDetails.netSalary.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">Loading salary data...</p>
                )}
              </div>

              {/* Quick Actions */}
              <div className="card">
                <div className="flex items-center mb-4">
                  <Settings className="h-6 w-6 text-blue-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
                </div>
                <div className="space-y-2">
                  <button 
                    onClick={() => setActiveTab('leave')}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                  >
                    Request Leave
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors">
                    View Payslips
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors">
                    Update Profile
                  </button>
                </div>
              </div>
            </div>

            {/* Company Policies */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Company Policies</h3>
              {hrData?.policies && hrData.policies.length > 0 ? (
                <div className="space-y-3">
                  {hrData.policies.map((policy) => (
                    <div key={policy.id} className="border border-gray-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-2">{policy.title}</h4>
                      <p className="text-sm text-gray-600 line-clamp-2">{policy.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No policies available</p>
              )}
            </div>
          </motion.div>
        )}

        {/* Productivity Tab */}
        {activeTab === 'productivity' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Tasks */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Tasks</h3>
                  <button className="btn-primary text-sm py-2 px-3">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Task
                  </button>
                </div>
                
                {/* Add Task Form */}
                <form onSubmit={createTask} className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Task title"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Description (optional)"
                      value={newTask.description}
                      onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="LOW">Low Priority</option>
                      <option value="MEDIUM">Medium Priority</option>
                      <option value="HIGH">High Priority</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                    <button type="submit" className="w-full btn-primary text-sm py-2">
                      Create Task
                    </button>
                  </div>
                </form>

                {/* Tasks List */}
                <div className="space-y-2">
                  {productivityData?.tasks && productivityData.tasks.length > 0 ? (
                    productivityData.tasks.map((task) => (
                      <div key={task.id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                        <button
                          onClick={() => toggleTask(task.id, !task.completed)}
                          className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            task.completed
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-gray-300'
                          }`}
                        >
                          {task.completed && <CheckCircle className="h-3 w-3" />}
                        </button>
                        <div className="flex-1">
                          <p className={`text-sm ${task.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-xs text-gray-500">{task.description}</p>
                          )}
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          task.priority === 'URGENT' ? 'bg-red-100 text-red-800' :
                          task.priority === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                          task.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No tasks yet</p>
                  )}
                </div>
              </div>

              {/* Reminders (Alarms) */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Reminders / Alarms</h3>
                  <button className="btn-secondary text-sm py-2 px-3">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Reminder
                  </button>
                </div>

                {/* Add Reminder Form */}
                <form onSubmit={createReminder} className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Reminder title"
                      value={newReminder.title}
                      onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Message"
                      value={newReminder.message}
                      onChange={(e) => setNewReminder({ ...newReminder, message: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                    <input
                      type="datetime-local"
                      value={newReminder.remindAt}
                      onChange={(e) => setNewReminder({ ...newReminder, remindAt: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                    <button type="submit" className="w-full btn-secondary text-sm py-2">
                      Create Reminder
                    </button>
                  </div>
                </form>

                {/* Reminders List */}
                <div className="space-y-2">
                  {productivityData?.reminders && productivityData.reminders.length > 0 ? (
                    productivityData.reminders.map((reminder) => (
                      <div key={reminder.id} className="p-3 border border-gray-200 rounded-lg">
                        <div className="flex items-center space-x-2 mb-1">
                          <Bell className="h-4 w-4 text-blue-500" />
                          <span className="font-medium text-sm text-gray-900">{reminder.title}</span>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{reminder.message}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(reminder.remindAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No reminders yet</p>
                  )}
                </div>
              </div>
            </div>

            {/* Meeting Notes */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Meeting Notes</h3>
              {productivityData?.meetings && productivityData.meetings.length > 0 ? (
                <div className="space-y-3">
                  {productivityData.meetings.map((meeting) => (
                    <div key={meeting.id} className="border border-gray-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-2">{meeting.title}</h4>
                      <p className="text-sm text-gray-600 mb-2">{meeting.content}</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{new Date(meeting.date).toLocaleDateString()}</span>
                        <span>{meeting.attendees.length} attendees</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No meeting notes yet</p>
              )}
            </div>

            {/* Create Meeting */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Schedule a Meeting</h3>
                <button className="btn-secondary text-sm py-2 px-3">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Meeting
                </button>
              </div>

              <form onSubmit={createMeeting} className="mb-2 p-4 bg-gray-50 rounded-lg">
                <div className="grid md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Title"
                    value={newMeeting.title}
                    onChange={(e) => setNewMeeting({ ...newMeeting, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    required
                  />
                  <input
                    type="datetime-local"
                    value={newMeeting.date}
                    onChange={(e) => setNewMeeting({ ...newMeeting, date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Attendees (comma-separated)"
                    value={newMeeting.attendees}
                    onChange={(e) => setNewMeeting({ ...newMeeting, attendees: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm md:col-span-2"
                  />
                  <input
                    type="text"
                    placeholder="Agenda / Notes"
                    value={newMeeting.content}
                    onChange={(e) => setNewMeeting({ ...newMeeting, content: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm md:col-span-2"
                  />
                </div>
                <button type="submit" className="w-full btn-secondary text-sm py-2 mt-3">
                  Create Meeting
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {/* Secure Access Tab */}
        {activeTab === 'secure' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Secure Documents</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {documents.length > 0 ? (
                  documents.map((doc) => (
                      <div key={doc.id} className="border border-gray-200 rounded-lg p-4 cursor-pointer hover:bg-gray-50" onClick={() => setOpenDoc(doc)}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 text-sm">{doc.title}</h4>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          doc.accessLevel === 'CONFIDENTIAL' ? 'bg-red-100 text-red-800' :
                          doc.accessLevel === 'ADMIN' ? 'bg-orange-100 text-orange-800' :
                          doc.accessLevel === 'EMPLOYEE' ? 'bg-blue-100 text-blue-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {doc.accessLevel}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{doc.category}</p>
                      <p className="text-xs text-gray-500 line-clamp-2">{doc.content}</p>
                      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                        <span>{doc.user.name}</span>
                        <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 col-span-full">No documents available</p>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Leave Requests Tab */}
        {activeTab === 'leave' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Submit Leave Request */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Request Leave</h3>
                <form onSubmit={submitLeaveRequest} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type</label>
                    <select
                      value={leaveForm.leaveType}
                      onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    >
                      <option value="ANNUAL">Annual Leave</option>
                      <option value="SICK">Sick Leave</option>
                      <option value="PERSONAL">Personal Leave</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={leaveForm.startDate}
                      onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                    <input
                      type="date"
                      value={leaveForm.endDate}
                      onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                    <textarea
                      value={leaveForm.reason}
                      onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      rows={4}
                      placeholder="Please provide a reason for your leave request (minimum 10 characters)"
                      required
                    />
                  </div>
                  <button type="submit" className="w-full btn-primary">
                    Submit Leave Request
                  </button>
                </form>
              </div>

              {/* My Leave Requests */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">My Leave Requests</h3>
                <div className="space-y-3">
                  {myLeaveRequests.length > 0 ? (
                    myLeaveRequests.map((request) => (
                      <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            request.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                            request.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {request.status}
                          </span>
                          <span className="text-sm text-gray-600">{request.leaveType}</span>
                        </div>
                        <div className="text-sm text-gray-700 mb-1">
                          {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()}
                          <span className="text-gray-500 ml-2">({request.days} days)</span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{request.reason}</p>
                        {request.rejectionReason && (
                          <p className="text-xs text-red-600">Rejection reason: {request.rejectionReason}</p>
                        )}
                        <p className="text-xs text-gray-500">
                          Submitted: {new Date(request.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No leave requests yet</p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* AI Assistant Tab */}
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
                userRole="EMPLOYEE"
                className="h-[600px]"
              />
            </div>
          </motion.div>
        )}
      </div>
      {openDoc && (
        <DocumentModal doc={openDoc} onClose={() => setOpenDoc(null)} />
      )}
    </div>
  )
}

// Document Modal
function DocumentModal({ doc, onClose }: { doc: any, onClose: () => void }) {
  if (!doc) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        <div className="p-4 border-b flex items-center justify-between">
          <h4 className="text-lg font-semibold text-gray-900">{doc.title}</h4>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <div className="p-4">
          <div className="text-xs text-gray-500 mb-2">
            <span className="mr-2">Category: {doc.category}</span>
            <span className="mr-2">Access: {doc.accessLevel}</span>
            <span>By: {doc.user?.name}</span>
          </div>
          <pre className="whitespace-pre-wrap text-sm text-gray-800">{doc.content}</pre>
        </div>
        <div className="p-4 border-t flex justify-end">
          <button onClick={onClose} className="btn-secondary px-4">Close</button>
        </div>
      </div>
    </div>
  )
}
