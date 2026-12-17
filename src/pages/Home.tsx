import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { USE_MOCK } from '../cloud/config'

const STEPS = [
  { icon: '📷', t: '上传照片', d: '拍一张孩子的照片，作为故事主角的原型' },
  { icon: '✨', t: '选主题与风格', d: '圣诞奇遇 / 认识颜色 / 数数 / 分享… 可选语言与页数' },
  { icon: '📖', t: 'AI 写故事 + 出画', d: '自动生成分页故事、插画、朗读配音' },
  { icon: '🔗', t: '分享 / 下载', d: '生成有声绘本电子书，一键分享给家人' },
]

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="page">
      {/* Hero */}
      <section style={{ textAlign: 'center', padding: '40px 0 30px' }}>
        <h1 style={{ fontSize: 38, margin: 0, lineHeight: 1.25, fontWeight: 700 }}>
          把孩子的照片，变成一本<br />
          <span style={{ color: 'var(--brand)' }}>TA 自己当主角的有声绘本</span>
        </h1>
        <p className="subtitle" style={{ maxWidth: 520, margin: '14px auto 0' }}>
          上传一张照片 → 选主题 → AI 写故事、画插画、配朗读 → 得到一本可分享给家人的有声绘本电子书。
          适合 2-3 岁早教启蒙。
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 22, flexWrap: 'wrap' }}>
          {user ? (
            <button className="btn btn-primary" onClick={() => navigate('/create')}>开始创作 →</button>
          ) : (
            <button className="btn btn-primary" onClick={() => navigate('/login')}>登录 / 注册</button>
          )}
          <button className="btn btn-soft" onClick={() => document.getElementById('steps')?.scrollIntoView({ behavior: 'smooth' })}>
            怎么工作
          </button>
        </div>
        {USE_MOCK && (
          <p className="muted" style={{ marginTop: 14 }}>
            ⚠️ 云服务资源紧张暂未接通，当前为演示模式（作品存本地）。接通后自动切换真实账号与云存储。
          </p>
        )}
      </section>

      {/* 示例封面 */}
      <section style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 40 }}>
        {[
          { e: '🎄', t: 'Hugo 的圣诞奇遇', c: 'linear-gradient(150deg,#fde9e4,#f4ecd6)' },
          { e: '🐶', t: '小宇学会分享', c: 'linear-gradient(150deg,#e9f7ee,#f4ecd6)' },
          { e: '🌈', t: '朵朵认识颜色', c: 'linear-gradient(150deg,#eef3fd,#fde9e4)' },
        ].map((b) => (
          <div key={b.t} className="book-card" style={{ width: 200 }} onClick={() => navigate(user ? '/create' : '/login')}>
            <div className="book-cover" style={{ background: b.c }}>
              <span>{b.e}</span>
            </div>
            <div className="book-body">
              <h3>{b.t}</h3>
              <div className="meta">示例 · 12 页 · 有声</div>
            </div>
          </div>
        ))}
      </section>

      {/* 步骤 */}
      <section id="steps" className="card">
        <h2 className="title">怎么工作</h2>
        <p className="subtitle">四步，从一张照片到一本有声绘本</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
          {STEPS.map((s, i) => (
            <div key={s.t} style={{ padding: 16, background: '#fbfaf7', borderRadius: 14 }}>
              <div style={{ fontSize: 30, marginBottom: 8 }}>{s.icon}</div>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>
                {i + 1}. {s.t}
              </h3>
              <p className="muted" style={{ margin: 0 }}>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <p style={{ textAlign: 'center', marginTop: 30 }}>
        <Link to={user ? '/shelf' : '/login'} className="muted">
          {user ? '去我的书架 →' : '登录后开始 →'}
        </Link>
      </p>
      <p style={{ textAlign: 'center', marginTop: 10 }}>
        <Link to="/admin/login" className="muted" style={{ fontSize: 12, opacity: 0.7 }}>
          Owner 管理入口
        </Link>
      </p>
    </div>
  )
}
