'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  LogOut,
  Upload,
  Save,
  X,
  Camera,
} from 'lucide-react'

interface EmployeeProfile {
  id: string
  employeeId: string
  department: string
  designation: string
  joinDate: string
  profilePicture?: string
  bio?: string
  phoneNumber?: string
  location?: string
  user: {
    id: string
    name: string
    email: string
  }
}

export default function EmployeeProfilePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [profile, setProfile] = useState<EmployeeProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    bio: '',
    phoneNumber: '',
    location: '',
    department: '',
    designation: '',
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchProfile()
    }
  }, [status, session, router])

  const fetchProfile = async () => {
    try {
      const response = await fetch('/api/employee/profile')
      if (response.ok) {
        const data = await response.json()
        setProfile(data.profile)
        setFormData({
          name: data.profile.user.name || '',
          email: data.profile.user.email || '',
          bio: data.profile.bio || '',
          phoneNumber: data.profile.phoneNumber || '',
          location: data.profile.location || '',
          department: data.profile.department || '',
          designation: data.profile.designation || '',
        })
        if (data.profile.profilePicture) {
          setImagePreview(data.profile.profilePicture)
        }
      } else {
        setMessage({ type: 'error', text: 'Failed to load profile' })
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
      setMessage({ type: 'error', text: 'Error loading profile' })
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Image size must be less than 5MB' })
        return
      }
      
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
        setImageFile(file)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      const submitData = new FormData()
      submitData.append('name', formData.name)
      submitData.append('bio', formData.bio)
      submitData.append('phoneNumber', formData.phoneNumber)
      submitData.append('location', formData.location)

      if (imageFile) {
        submitData.append('profilePicture', imageFile)
      }

      const response = await fetch('/api/employee/profile', {
        method: 'PUT',
        body: submitData,
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Profile updated successfully!' })
        fetchProfile()
        setImageFile(null)
      } else {
        const data = await response.json()
        setMessage({ type: 'error', text: data.error || 'Failed to update profile' })
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      setMessage({ type: 'error', text: 'Error updating profile' })
    } finally {
      setSaving(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen gradient-bg dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!session || !profile) {
    return null
  }

  return (
    <div className="min-h-screen gradient-bg dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <User className="h-6 w-6 text-primary-600 mr-2" />
              <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">My Profile</h1>
            </div>
            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <button
                onClick={() => signOut()}
                className="flex items-center text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                <LogOut className="h-5 w-5 mr-1" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success/Error Message */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg flex items-center justify-between ${
              message.type === 'success'
                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 border border-green-300 dark:border-green-700'
                : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-700'
            }`}
          >
            <span>{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              className="hover:opacity-70 transition-opacity"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Profile Picture Section */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50 mb-6 flex items-center">
              <Camera className="h-6 w-6 mr-2 text-primary-600" />
              Profile Picture
            </h2>

            <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
              {/* Current/Preview Picture */}
              <div className="flex flex-col items-center">
                <div className="h-32 w-32 rounded-lg bg-gray-200 dark:bg-slate-700 overflow-hidden border-2 border-primary-200 dark:border-primary-800 flex items-center justify-center">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-16 w-16 text-gray-400" />
                  )}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  {imageFile ? 'New picture' : 'Current picture'}
                </p>
              </div>

              {/* Upload Section */}
              <div className="flex-1">
                <label className="block">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <div className="flex items-center justify-center w-full px-6 py-4 border-2 border-dashed border-primary-300 dark:border-primary-700 rounded-lg cursor-pointer hover:bg-primary-50 dark:hover:bg-slate-700/50 transition-colors">
                    <div className="text-center">
                      <Upload className="h-8 w-8 text-primary-600 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Click to upload profile picture
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        PNG, JPG up to 5MB
                      </p>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Basic Information */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50 mb-6 flex items-center">
              <User className="h-6 w-6 mr-2 text-primary-600" />
              Basic Information
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Employee ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Employee ID
                </label>
                <div className="input-field !bg-gray-50 dark:!bg-slate-600 cursor-not-allowed">
                  <span className="text-gray-600 dark:text-gray-300">{profile.employeeId}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Auto-generated (Read-only)</p>
              </div>

              {/* Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="input-field"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email Address
                </label>
                <div className="input-field !bg-gray-50 dark:!bg-slate-600 cursor-not-allowed">
                  <span className="text-gray-600 dark:text-gray-300">{formData.email}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Cannot be changed</p>
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                  <Phone className="h-4 w-4 mr-1" />
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  placeholder="+91-9876543210"
                  className="input-field"
                />
              </div>

              {/* Location */}
              <div>
                <label htmlFor="location" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                  <MapPin className="h-4 w-4 mr-1" />
                  Location
                </label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="City, Country"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Work Information */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50 mb-6 flex items-center">
              <Briefcase className="h-6 w-6 mr-2 text-primary-600" />
              Work Information
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Department
                </label>
                <div className="input-field !bg-gray-50 dark:!bg-slate-600 cursor-not-allowed">
                  <span className="text-gray-600 dark:text-gray-300">{formData.department}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Contact HR to change</p>
              </div>

              {/* Designation */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Designation
                </label>
                <div className="input-field !bg-gray-50 dark:!bg-slate-600 cursor-not-allowed">
                  <span className="text-gray-600 dark:text-gray-300">{formData.designation}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Contact HR to change</p>
              </div>

              {/* Join Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  Join Date
                </label>
                <div className="input-field !bg-gray-50 dark:!bg-slate-600 cursor-not-allowed">
                  <span className="text-gray-600 dark:text-gray-300">
                    {new Date(profile.joinDate).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bio Section */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50 mb-6">About You</h2>

            <div>
              <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                placeholder="Write something about yourself..."
                rows={5}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-50 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                {formData.bio.length}/500 characters
              </p>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => {
                setImagePreview(profile.profilePicture || null)
                setImageFile(null)
                fetchProfile()
                setMessage(null)
              }}
              disabled={saving}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg font-medium transition-colors"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5 mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
