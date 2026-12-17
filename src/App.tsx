import React, { useEffect, useState } from 'react'
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { USE_MOCK } from './cloud/config'
import Login from './pages/Login'
import Bookshelf from './pages/Bookshelf'
import Create from './pages/Create'
import Reader from './pages/Reader'
import Home from './pages/Home'
import Admin from './pages/Admin'
import AdminLogin from './pages/AdminLogin'

// 极简全局 toast
function useToast() {
  const [msg, setMsg] = useState('')
  const [show, setShow] = useState(false)
  function toast(text: string) {
    setMsg(text)
    setShow(true)
    setTimeout(() => setShow(false), 3200)
  }
  return { toast, msg, show }
}

const ToastCtx = React.createContext<ReturnType<typeof useToast>>(null as any)
export const useAppToast = () => React.useContext(ToastCtx)

function TopBar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const loc = useLocation()
  const { toast } = useAppToast()
  return (
    <div className="topbar">
      <div className="brand">
        孩子有声绘本<span className="dot">.</span>
        {USE_MOCK && <span className="badge-mock" style={{ marginLeft: 10 }}>演示模式 · 云服务未接通</span>}
      </div>
      <div className="nav">
        <Link to="/" className={loc.pathname === '/' ? 'active' : ''}>首页</Link>
        <Link to="/shelf" className={loc.pathname === '/shelf' ? 'active' : ''}>我的绘本</Link>
        {user ? (
          <>
            <Link to="/create" className={loc.pathname === '/create' ? 'active' : ''}>创作绘本</Link>
            {user.role === 'owner' && (
              <Link to="/admin" className={loc.pathname === '/admin' ? 'active' : ''}>管理 LLM</Link>
            )}
            <span className="avatar" title={user.name + (user.role === 'owner' ? '（owner）' : '')}>
              {(user.name || '?')[0].toUpperCase()}
            </span>
            <button onClick={async () => { await signOut(); toast('已退出'); navigate('/') }}>退出</button>
          </>
        ) : (
          <button className="btn btn-ghost" style={{ padding: '8px 14px' }} onClick={() => navigate('/login')}>登录</button>
        )}
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  useEffect(() => {
    if (!loading && !user) navigate('/login')
  }, [loading, user])
  if (loading || !user) return null
  return <>{children}</>
}

// owner 专属守卫：非 owner（含未登录）一律跳到 owner 登录页
function RequireOwner({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  useEffect(() => {
    if (!loading && user?.role !== 'owner') navigate('/admin/login', { replace: true })
  }, [loading, user])
  if (loading || user?.role !== 'owner') return null
  return <>{children}</>
}

export default function App() {
  const t = useToast()
  return (
    <ToastCtx.Provider value={t}>
      <TopBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/shelf" element={<RequireAuth><Bookshelf /></RequireAuth>} />
        <Route path="/create" element={<RequireAuth><Create /></RequireAuth>} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<RequireOwner><Admin /></RequireOwner>} />
        <Route path="/read/:id" element={<Reader />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {t.show && <div className="toast">{t.msg}</div>}
    </ToastCtx.Provider>
  )
}
