import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { cloud } from '../cloud/service'
import { useAppToast } from '../App'
import type { LlmPreset } from '../types'
import type { ModelOption } from '../cloud/service'
import {
  getApiKey, setApiKey, getModel, setModel, getEndpoint, setEndpoint, DEFAULT_ENDPOINT,
} from '../cloud/imagegen'

export default function Admin() {
  const { user } = useAuth()
  const { toast } = useAppToast()
  const [presets, setPresets] = useState<LlmPreset[]>([])
  const [models, setModels] = useState<ModelOption[]>([])
  const [loading, setLoading] = useState(true)

  // 表单状态（null = 未编辑）
  const [editing, setEditing] = useState<LlmPreset | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [busy, setBusy] = useState(false)

  // 绘图服务（owner 专属，存本机浏览器）——模型名和端点都由 owner 自填，不 hardcode
  const [drawKey, setDrawKey] = useState(getApiKey())
  const [drawModel, setDrawModel] = useState(getModel())
  const [drawEndpoint, setDrawEndpoint] = useState(getEndpoint())
  const [showDrawKey, setShowDrawKey] = useState(false)

  function saveDrawing() {
    setApiKey(drawKey)
    setModel(drawModel)
    setEndpoint(drawEndpoint)
    toast(drawKey.trim() ? '绘图服务已配置（存本机浏览器）' : '已清除绘图 key')
  }

  async function load() {
    setLoading(true)
    try {
      const [p, m] = await Promise.all([cloud.llm.listPresets(), cloud.llm.listModels()])
      setPresets(p)
      setModels(m)
    } catch (e: any) {
      toast(e?.message || '加载 LLM 预设失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'owner') load()
  }, [user?.role])

  // —— 非 owner：锁页 ——
  if (user?.role !== 'owner') {
    return (
      <div className="page">
        <div className="empty card" style={{ maxWidth: 420, margin: '40px auto', textAlign: 'center' }}>
          <div className="big">🔒</div>
          <h2 style={{ margin: '6px 0' }}>仅 Owner 可访问</h2>
          <p className="muted">
            LLM 管理后台只有应用所有者（owner）才能登录查看与修改。
            {user ? (
              <span> 当前账号「{user.name}」没有 owner 权限。</span>
            ) : null}
          </p>
          <p className="muted">如果你是 owner，请用 owner 邮箱 + 口令从管理入口登录。</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
            <Link to="/admin/login" className="btn btn-primary">Owner 登录</Link>
            <Link to="/" className="btn btn-soft">回首页</Link>
            {user && <Link to="/shelf" className="btn btn-ghost">去我的书架</Link>}
          </div>
        </div>
      </div>
    )
  }

  // —— owner：管理后台 ——
  function blank(): LlmPreset {
    const m = models[0]
    return {
      id: 'preset_' + Date.now().toString(36),
      name: '',
      model: m?.id || '',
      modelLabel: m?.name,
      systemPrompt: '你是专业的儿童绘本作家，为 2-3 岁早教写故事，输出分页 JSON。',
      temperature: 0.7,
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
  }

  function openNew() {
    setEditing(blank())
    setIsNew(true)
  }
  function openEdit(p: LlmPreset) {
    setEditing({ ...p })
    setIsNew(false)
  }
  function closeEdit() {
    setEditing(null)
    setIsNew(false)
  }

  async function submit() {
    if (!editing) return
    if (!editing.name.trim()) {
      toast('填个预设名')
      return
    }
    if (!editing.model) {
      toast('选个模型')
      return
    }
    setBusy(true)
    try {
      await cloud.llm.savePreset(editing)
      toast(isNew ? '已新增预设' : '已保存')
      closeEdit()
      load()
    } catch (e: any) {
      toast(e?.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  async function remove(p: LlmPreset) {
    if (!confirm(`删除预设「${p.name}」？此操作不可撤销。`)) return
    setBusy(true)
    try {
      await cloud.llm.deletePreset(p.id)
      toast('已删除')
      load()
    } catch (e: any) {
      toast(e?.message || '删除失败')
    } finally {
      setBusy(false)
    }
  }

  async function toggle(p: LlmPreset) {
    try {
      await cloud.llm.savePreset({ ...p, enabled: !p.enabled, updatedAt: Date.now() })
      toast(p.enabled ? '已停用' : '已启用')
      load()
    } catch (e: any) {
      toast(e?.message || '操作失败')
    }
  }

  const enabledCount = presets.filter((p) => p.enabled).length

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="title">管理 LLM 预设</h1>
          <p className="subtitle">
            共 {presets.length} 个预设 · {enabledCount} 个启用 · 故事生成时读取"启用中"的预设
          </p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ 新增预设</button>
      </div>

      {/* 绘图服务配置（owner 专属）——孩子照片生成插画用 */}
      <div className="card" style={{ marginBottom: 16, border: '1px solid var(--brand)', background: '#fffaf8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16 }}>🖼️ 绘图服务配置</h3>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>
              孩子照片生成绘本插画用。仅 owner 可见可改；普通用户创作页不会显示 key。
              {drawKey ? <span style={{ color: '#2e8b57' }}> 已配置 ✓</span> : <span style={{ color: '#c0392b' }}> 未配置</span>}
            </p>
          </div>
          <button className="btn btn-ghost" onClick={() => setShowDrawKey(!showDrawKey)}>
            {showDrawKey ? '收起' : '配置绘图 key'}
          </button>
        </div>
        {showDrawKey && (
          <div style={{ marginTop: 14 }}>
            <div className="field">
              <label>API key（存本机浏览器，不上传）</label>
              <input
                type="password"
                value={drawKey}
                onChange={(e) => setDrawKey(e.target.value)}
                placeholder="粘贴你的绘图服务 key"
              />
            </div>
            <div className="field">
              <label>绘图模型名（自行填写，例如 gemini-2.5-flash-image / gemini-3-pro-image）</label>
              <input
                value={drawModel}
                onChange={(e) => setDrawModel(e.target.value)}
                placeholder="模型 id"
              />
            </div>
            <div className="field">
              <label>API 端点模板</label>
              <input
                value={drawEndpoint}
                onChange={(e) => setDrawEndpoint(e.target.value)}
                placeholder={DEFAULT_ENDPOINT}
              />
              <p className="muted" style={{ margin: '6px 0 0', fontSize: 11, lineHeight: 1.5 }}>
                用 <code>{'{model}'}</code> 和 <code>{'{key}'}</code> 作占位，请求时自动替换。留空则用默认 Gemini 端点。
                目前请求体按 Gemini 的 generateContent 格式发送；换别家服务需其接口兼容该格式。
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={saveDrawing}>保存绘图配置</button>
              {drawKey && <button className="btn btn-ghost" onClick={() => { setDrawKey(''); setApiKey(''); toast('已清除 key') }}>清除 key</button>}
              <button className="btn btn-ghost" onClick={() => { setDrawEndpoint(DEFAULT_ENDPOINT); setEndpoint(DEFAULT_ENDPOINT); toast('端点已重置为默认') }}>重置端点</button>
            </div>
            <p className="muted" style={{ margin: '10px 0 0', fontSize: 11, lineHeight: 1.5 }}>
              安全说明：key 存本机浏览器 localStorage，同源页面脚本仍可读到——这是"前端存 key"的固有限制。
              真正隐藏 key 需要后端代理（等云服务开通）。公开部署前请务必移除。
            </p>
          </div>
        )}
      </div>

      {/* 平台可用模型提示 */}
      <div className="card" style={{ marginBottom: 16, padding: '14px 18px' }}>
        <p style={{ margin: 0, fontSize: 14 }}>
          <strong>平台可用模型</strong>（可选项来自云服务的模型目录，共 {models.length} 个）：
          {models.length === 0
            ? '暂无（云服务未接通或目录为空）'
            : ' ' + models.map((m) => m.name).join('、')}
        </p>
        <p className="muted" style={{ margin: '6px 0 0' }}>
          注意：平台"开/关某个模型"需在 WorkBuddy 控制台操作；这里管理的是"LLM 预设"（模型+提示词+参数），供故事生成使用。
        </p>
      </div>

      {/* 预设列表 */}
      {loading ? (
        <p className="muted">加载中…</p>
      ) : presets.length === 0 ? (
        <div className="empty card">
          <div className="big">⚙️</div>
          <p>还没有 LLM 预设</p>
          <p className="muted">点"新增预设"创建一个，故事生成器会用它。</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {presets.map((p) => (
            <div key={p.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 220, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 16 }}>{p.name}</h3>
                  <span
                    style={{
                      fontSize: 12,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: p.enabled ? '#e6f7ec' : '#f1efe9',
                      color: p.enabled ? '#2e8b57' : '#888',
                    }}
                  >
                    {p.enabled ? '启用中' : '已停用'}
                  </span>
                </div>
                <p className="muted" style={{ margin: '6px 0' }}>
                  模型：<strong>{p.modelLabel || p.model}</strong> · 温度 {p.temperature}
                  {p.maxTokens ? ` · 最大 ${p.maxTokens} 字` : ''}
                </p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-soft)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {p.systemPrompt}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="ctl" onClick={() => toggle(p)}>{p.enabled ? '停用' : '启用'}</button>
                <button className="ctl" onClick={() => openEdit(p)}>编辑</button>
                <button className="ctl" onClick={() => remove(p)} style={{ color: 'var(--brand)' }}>删除</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 编辑 / 新增表单 */}
      {editing && (
        <div className="card" style={{ marginTop: 16, border: '1px solid var(--brand)', background: '#fffaf8' }}>
          <h3 style={{ margin: '0 0 12px' }}>{isNew ? '新增 LLM 预设' : `编辑：${editing.name}`}</h3>

          <div className="field">
            <label>预设名</label>
            <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="例如：圣诞故事官 / 早教启蒙" />
          </div>

          <div className="field">
            <label>模型（来自平台模型目录）</label>
            {models.length === 0 ? (
              <input value={editing.model} onChange={(e) => setEditing({ ...editing, model: e.target.value, modelLabel: undefined })} placeholder="模型 id" />
            ) : (
              <select
                value={editing.model}
                onChange={(e) => {
                  const m = models.find((x) => x.id === e.target.value)
                  setEditing({ ...editing, model: e.target.value, modelLabel: m?.name })
                }}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 12, fontSize: 14, background: '#fbfaf7', fontFamily: 'inherit' }}
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id} disabled={m.disabled}>
                    {m.name} {m.disabled ? '（已停用）' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="field">
            <label>系统提示词（story generator 的 system prompt）</label>
            <textarea
              value={editing.systemPrompt}
              onChange={(e) => setEditing({ ...editing, systemPrompt: e.target.value })}
              rows={3}
              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 12, fontSize: 14, background: '#fbfaf7', fontFamily: 'inherit', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <div className="field" style={{ flex: 1, minWidth: 160 }}>
              <label>温度 temperature（{editing.temperature}）</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={editing.temperature}
                onChange={(e) => setEditing({ ...editing, temperature: parseFloat(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 140 }}>
              <label>最大字数（可选）</label>
              <input
                type="number"
                value={editing.maxTokens ?? ''}
                onChange={(e) => setEditing({ ...editing, maxTokens: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                placeholder="如 2000"
                style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 12, fontSize: 14, background: '#fbfaf7', fontFamily: 'inherit' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={submit} disabled={busy}>{busy ? '保存中…' : isNew ? '创建' : '保存'}</button>
            <button className="btn btn-soft" onClick={closeEdit} disabled={busy}>取消</button>
          </div>
        </div>
      )}
    </div>
  )
}
