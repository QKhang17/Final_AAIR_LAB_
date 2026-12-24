import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import { useAuth } from '../context/AuthContext'
import { getRoleConfig } from '../config/roles'
import { api } from '../services/api'
import { useFetchData } from '../hooks/useFetchData'

export default function DashboardPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const config = useMemo(() => getRoleConfig(user.role), [user.role])
  const fetchStats = useCallback(async () => {
    const response = await api('/dashboard')
    return response.data && Object.keys(response.data).length ? response.data : {}
  }, [])
  const { data: stats, isLoading: loading, error, refetch: loadStats } = useFetchData(fetchStats)

  async function handleLogout() {
    if (!window.confirm('Log out of the system?')) return
    if (await logout()) navigate('/login', { replace: true })
    else window.alert('Unable to log out. Please try again.')
  }

  return (
    <div className="workspace" style={{ '--role-accent': config.accent }}>
      <aside className={`workspace-sidebar ${menuOpen ? 'workspace-sidebar--open' : ''}`}>
        <Brand />
        <button aria-label="Close navigation" className="sidebar-close" onClick={() => setMenuOpen(false)} type="button">
          <span className="material-symbols-outlined">close</span>
        </button>
        <div className="workspace-user">
          <span>{user.username.slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{user.username}</strong>
            <small>{config.label}</small>
          </div>
        </div>
        <nav className="workspace-nav">
          <Link className="active" to={config.route}>
            <span className="material-symbols-outlined">grid_view</span> Overview
          </Link>
          {config.actions.map(([title, , icon]) => (
            <a href={`#${title.toLowerCase().replaceAll(' ', '-')}`} key={title}>
              <span className="material-symbols-outlined">{icon}</span> {title}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/"><span className="material-symbols-outlined">home</span> Home</Link>
          <button onClick={handleLogout} type="button">
            <span className="material-symbols-outlined">logout</span> Log out
          </button>
        </div>
      </aside>

      {menuOpen && <button type="button" className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close menu" />}

      <main className="workspace-main">
        <header className="workspace-header">
          <button aria-label="Open navigation" aria-expanded={menuOpen} className="mobile-menu" onClick={() => setMenuOpen(true)} type="button">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div>
            <p>{config.eyebrow}</p>
            <strong>{config.label}</strong>
          </div>
          <div className="workspace-header__right">
            <span className="status-dot">System operational</span>
          </div>
        </header>

        <div className="workspace-content">
          <section className="welcome-panel">
            <div>
              <p className="section-kicker">YOUR WORKSPACE</p>
              <h1>Hello, {user.username}.</h1>
              <p>{config.description}</p>
            </div>
            <div className="role-badge">
              <span className="material-symbols-outlined">badge</span>
              <small>Current role</small>
              <strong>{config.shortLabel}</strong>
            </div>
          </section>

          <section className="stats-grid" aria-label="Quick statistics">
            {loading && <p className="workspace-data-state">Loading data...</p>}
            {!loading && error && <div className="workspace-data-state workspace-data-state--error"><p role="alert">{error.message}</p><button onClick={loadStats} type="button">Try again</button></div>}
            {!loading && !error && stats && Object.entries(stats).length > 0 && Object.entries(stats).map(([label, value]) => (
              <article key={label}><span>{label}</span><strong>{String(value)}</strong></article>
            ))}
            {!loading && !error && stats && Object.entries(stats).length === 0 && <p className="workspace-data-state">No data available.</p>}
          </section>

          <section className="workspace-section">
            <div className="workspace-section__heading">
              <div>
                <p className="section-kicker">QUICK ACCESS</p>
                <h2>Key tasks</h2>
              </div>
              <span>{new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date())}</span>
            </div>
            <div className="action-grid">
              {config.actions.map(([title, text, icon], index) => (
                <article id={title.toLowerCase().replaceAll(' ', '-')} key={title}>
                  <span className="action-grid__index">0{index + 1}</span>
                  <span className="action-grid__icon material-symbols-outlined">{icon}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <Link to={user.role === 'RESULT_ANALYST' ? '/user/result-analysis/analysis' : `${config.route}/data`}>Open workspace <span className="material-symbols-outlined">arrow_forward</span></Link>
                </article>
              ))}
            </div>
          </section>

          <section className="account-note">
            <span className="material-symbols-outlined">shield_lock</span>
            <div>
              <strong>Protected sign-in session</strong>
              <p>Your account is authenticated through the Spring Boot API, and the JWT is stored for this browser session.</p>
            </div>
            <span className="account-note__active">ACTIVE</span>
          </section>
        </div>
      </main>
    </div>
  )
}
