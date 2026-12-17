import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { cloud } from '../cloud/service'

export default function Login() {
  const { user, signIn, isMock } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // 已登录直接进书架
  if (user) navigate('/shelf')

  async function submit() {
    if (!name.trim() && !email.trim()) {
      setErr('至少填一个昵称或邮箱')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await signIn(name.trim(), email.trim())
      navigate('/shelf')
    } catch (e: any) {
      setErr(e?.message || '登录失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  // 真云 Email OTP（云服务接通后启用）
  async function otpSend() {
    if (!cloud.otp || !email) return
    setBusy(true)
    try {
      await cloud.otp.send(email)
      setErr('')
      alert('验证码已发送（真云模式）。请查收并填写验证码。')
    } catch (e: any) {
      setErr(e?.message || '发送失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="login-logo">
          孩子<span className="em">有声绘本</span>
        </div>
        <p className="subtitle" style={{ textAlign: 'center' }}>
          上传孩子照片，让TA成为故事主角
        </p>

        <div className="field">
          <label>昵称（可选）</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：小宇妈妈" />
        </div>

        {isMock ? (
          <div className="field">
            <label>邮箱（演示模式可随便填）</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
        ) : (
          <div className="field">
            <label>邮箱（真云模式，收验证码）</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
        )}

        {err && <p style={{ color: '#e85d4a', fontSize: 13, margin: '4px 0 12px' }}>{err}</p>}

        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy} onClick={submit}>
          {isMock ? (busy ? '登录中…' : '进入（演示登录）') : '登录 / 注册'}
        </button>

        {!isMock && (
          <button className="btn btn-soft" style={{ width: '100%', marginTop: 10 }} disabled={busy || !email} onClick={otpSend}>
            发送邮箱验证码
          </button>
        )}

        {isMock && (
          <p className="muted" style={{ marginTop: 14, textAlign: 'center' }}>
            云服务资源紧张暂未接通，当前为演示模式：登录与作品保存在本地。接通后自动切换真实账号。
          </p>
        )}
      </div>
    </div>
  )
}
