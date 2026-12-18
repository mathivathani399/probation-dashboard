import api from './api'
import { User } from '../types'

export const authService = {
  async googleLogin(token: string): Promise<{ token: string; user: User }> {
    const response = await api.post('/auth/google', { token })
    return response.data
  },

  async devLogin(role: 'HR' | 'MANAGER' | 'EMPLOYEE'): Promise<{ token: string; user: User }> {
    const response = await api.post('/auth/dev-login', { role })
    return response.data
  },

  async getProfile(): Promise<User> {
    const response = await api.get('/auth/profile')
    return response.data
  },

  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },
}
