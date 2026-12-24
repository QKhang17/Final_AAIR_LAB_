import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getCurrentUserApi, loginApi, logoutApi } from '../services/api'

const AuthContext = createContext(null)

function clearLegacyStorage() {
  for (const storage of [sessionStorage, localStorage]) {
    storage.removeItem('aair_access_token')
    storage.removeItem('aair_user')
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let active = true
    clearLegacyStorage()
    getCurrentUserApi().then(response => { if (active) setUser(response.data) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setReady(true) })
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    async login(credentials) {
      const response = await loginApi(credentials)
      setUser(response.data.user)
      return response.data.user
    },
    async logout() {
      try { await logoutApi(); setUser(null); clearLegacyStorage(); return true }
      catch { return false }
    },
  }), [user])

  if (!ready) return <div role="status">Loading workspace…</div>
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
