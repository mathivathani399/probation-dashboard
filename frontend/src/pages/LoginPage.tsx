import { GoogleLogin, CredentialResponse } from '@react-oauth/google'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { authService } from '../services/authService'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const handleSuccess = async (credentialResponse: CredentialResponse) => {
    try {
      if (!credentialResponse.credential) {
        toast.error('No credential received')
        return
      }

      const { token, user } = await authService.googleLogin(credentialResponse.credential)
      setAuth(user, token)
      toast.success(`Welcome, ${user.name}!`)
      navigate('/')
    } catch (error: any) {
      console.error('Login error:', error)
      toast.error(error.response?.data?.error || 'Login failed')
    }
  }

  const handleError = () => {
    toast.error('Google sign-in failed')
  }

  const handleDevLogin = async (role: 'HR' | 'MANAGER' | 'EMPLOYEE') => {
    try {
      const { token, user } = await authService.devLogin(role)
      setAuth(user, token)
      toast.success(`Signed in as ${user.name} (${user.role})`)
      navigate('/')
    } catch (error: any) {
      console.error('Dev login error:', error)
      toast.error(error.response?.data?.error || 'Dev login failed')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="card max-w-md w-full text-center">
        <div className="mb-8">
          <img src="/bizom-logo.png" alt="Bizom" className="h-14 mx-auto mb-3 object-contain" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Probation Dashboard</h2>
          <p className="text-gray-600">
            Sign in with your @mobisy.com email to continue
          </p>
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={handleError}
            useOneTap
            theme="outline"
            size="large"
          />
        </div>

        <div className="mt-8 text-sm text-gray-500">
          <p>Only Mobisy organization emails are allowed</p>
        </div>

        {import.meta.env.DEV && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-3">
              Dev Quick Login (No OAuth)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDevLogin('HR')}
                className="px-3 py-2 text-sm font-medium rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
              >
                HR
              </button>
              <button
                type="button"
                onClick={() => handleDevLogin('MANAGER')}
                className="px-3 py-2 text-sm font-medium rounded-lg bg-gray-800 text-white hover:bg-gray-900 transition-colors"
              >
                Manager
              </button>
              <button
                type="button"
                onClick={() => handleDevLogin('EMPLOYEE')}
                className="px-3 py-2 text-sm font-medium rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors"
              >
                Employee
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
