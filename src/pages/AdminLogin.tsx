import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { OWNER_EMAILS, USE_MOCK, OWNER_DEMO_PASSWORD } from '../cloud/config'

export default function AdminLogin() {
  const { signInOwner } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit() {
    if (!email.trim()) {
      setErr('请输入 owner 邮箱')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await signInOwner(email.trim(), password)
      navigate('/admin', { replace: true })
    } catch (e: any) {
      setErr(e?.message || 'owner 登录失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="login-logo">
          管理<span className="em">后台</span>
        </div>
        <p className="subtitle" style={{ textAlign: 'center' }}>
          仅应用所有者（Owner）可登录 · 管理故事生成所用的 LLM
        </p>

        <div className="field">
          <label>Owner 邮箱（须在白名单内）</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={OWNER_EMAILS[0]}
            list="owner-emails"
          />
          <datalist id="owner-emails">
            {OWNER_EMAILS.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
        </div>

        {USE_MOCK ? (
          <div className="field">
            <label>Owner 口令</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="演示口令见下方"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
              }}
            />
          </div>
        ) : (
          <p className="muted" style={{ fontSize: 13 }}>
            真云模式：请用 owner 邮箱通过验证码登录（下方入口），登录后自动识别 owner 身份。
          </p>
        )}

        {err && <p style={{ color: '#e85d4a', fontSize: 13, margin: '4px 0 12px' }}>{err}</p>}

        {USE_MOCK ? (
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy} onClick={submit}>
            {busy ? '验证中…' : '以 Owner 身份登录'}
          </button>
        ) : (
          <Link to="/login" className="btn btn-primary" style={{ width: '100%', display: 'block', textAlign: 'center' }}>
            前往邮箱验证码登录
          </Link>
        )}

        {USE_MOCK && import.meta.env.DEV && (
          <div className="card" style={{ marginTop: 16, background: '#fff8e6', border: '1px solid #f0d98a', padding: '12px 14px' }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>演示模式 owner 凭据（仅本地开发可见）</p>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6 }}>
              邮箱：<code>{OWNER_EMAILS[0]}</code>
              <br />
              口令：<code>{OWNER_DEMO_PASSWORD || '（未设置 VITE_OWNER_PASSWORD）'}</code>
              <br />
              云服务接通后改为邮箱验证码，口令失效。
            </p>
          </div>
        )}

        <p style={{ marginTop: 16, textAlign: 'center' }}>
          <Link to="/" className="muted" style={{ fontSize: 13 }}>← 回首页</Link>
        </p>
      </div>
    </div>
  )
}
