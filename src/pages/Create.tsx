import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { cloud } from '../cloud/service'
import { useAppToast } from '../App'
import { THEMES } from '../types'
import type { Lang, BookMeta, Story } from '../types'
import { hasDrawingConfig, fileToDataUrl, genHeroSheet, genPageImage, saveImage } from '../cloud/imagegen'

const PAGE_OPTIONS = [6, 8, 12, 16]
const LANGS: { id: Lang; label: string }[] = [
  { id: 'zh', label: '中文' },
  { id: 'th', label: '泰语' },
]

export default function Create() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useAppToast()
  const fileRef = useRef<HTMLInputElement>(null)

  const [photoId] = useState<string>('')
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('')

  const [heroName, setHeroName] = useState('')
  const [theme, setTheme] = useState('xmas')
  const [customTheme, setCustomTheme] = useState('')
  const [lang, setLang] = useState<Lang>('zh')
  const [pages, setPages] = useState(8)

  const drawingReady = hasDrawingConfig()
  const [story, setStory] = useState<Story | null>(null)
  const [genProgress, setGenProgress] = useState(0)
  const [genStage, setGenStage] = useState('')
  const [generating, setGenerating] = useState(false)
  const [savedBook, setSavedBook] = useState<BookMeta | null>(null)

  function reset() {
    setStory(null)
    setSavedBook(null)
    setGenProgress(0)
  }

  if (!user) return null

  // 生成完成 → 展示结果
  if (savedBook) {
    return (
      <div className="page">
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🎉</div>
          <h2 className="title">{savedBook.title}</h2>
          <p className="subtitle">{pages} 页 · {LANGS.find((l) => l.id === lang)?.label} · 已保存到书架</p>
          {story?.generatedBy && (
            <p className="muted" style={{ fontSize: 13 }}>故事由 LLM 预设生成：{story.generatedBy} · 插画由 Google Nano Banana 绘制</p>
          )}
          {story?.isCustomTheme && story?.themeAnalysis && (
            <div className="card" style={{ marginTop: 12, textAlign: 'left', background: '#f6f3ff', border: '1px solid #d9cef5' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>🧠 主题分析</p>
              <p className="muted" style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6 }}>{story.themeAnalysis}</p>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate(`/read/${savedBook!.id}`)}>翻开阅读 →</button>
            <button className="btn btn-soft" onClick={() => navigate('/shelf')}>去书架</button>
            <button className="btn btn-ghost" onClick={reset}>再创作一本</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="wizard">
        <div>
          <h1 className="title">创作一本绘本</h1>
          <p className="subtitle">孩子的照片当主角，AI 写故事 + 画图，生成一本有声绘本</p>

          <div className="card" style={{ marginBottom: 16 }}>
            <label className="muted" style={{ display: 'block', marginBottom: 10 }}>1. 主角（孩子）名字</label>
            <input
              style={{ width: '100%', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 12, fontSize: 15, fontFamily: 'inherit', background: '#fbfaf7' }}
              placeholder="例如：Hugo / 小宇 / 朵朵"
              value={heroName}
              onChange={(e) => setHeroName(e.target.value)}
            />
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <label className="muted" style={{ display: 'block', marginBottom: 10 }}>2. 主题（早教方向）</label>
            <div className="chips">
              {Object.entries(THEMES).map(([k, v]) => (
                <button key={k} className={'chip' + (theme === k ? ' active' : '')} onClick={() => setTheme(k)} title={v.desc}>{v.label}</button>
              ))}
              <button className={'chip' + (theme === 'custom' ? ' active' : '')} onClick={() => setTheme('custom')} title="自己决定主题，AI 分析后写成故事">✏️ 其他（自定义）</button>
            </div>
            {theme === 'custom' && (
              <div style={{ marginTop: 12 }}>
                <textarea
                  value={customTheme}
                  onChange={(e) => setCustomTheme(e.target.value)}
                  rows={3}
                  placeholder={'写下你想要的主题，例如：\n· 帮助小蚂蚁回家，学会乐于助人\n· 认识交通工具，喜欢小火车\n· 勇敢面对黑夜，不怕一个人睡'}
                  style={{ width: '100%', padding: '12px 14px', border: '1px solid var(--brand)', borderRadius: 12, fontSize: 14, fontFamily: 'inherit', background: '#fffaf8', resize: 'vertical' }}
                />
                <p className="muted" style={{ margin: '8px 0 0', fontSize: 12 }}>
                  AI 会分析这个主题（识别早教方向、提取关键词），据此写成一本主题贯穿每页的故事。
                  {customTheme.trim() && ' 当前演示模式，分析由本地关键词引擎模拟。'}
                </p>
              </div>
            )}
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <label className="muted" style={{ display: 'block', marginBottom: 10 }}>3. 语言</label>
            <div className="seg">
              {LANGS.map((l) => <button key={l.id} className={lang === l.id ? 'active' : ''} onClick={() => setLang(l.id)}>{l.label}</button>)}
            </div>
          </div>

          <div className="card">
            <label className="muted" style={{ display: 'block', marginBottom: 10 }}>4. 页数</label>
            <div className="seg">
              {PAGE_OPTIONS.map((n) => <button key={n} className={pages === n ? 'active' : ''} onClick={() => setPages(n)}>{n} 页</button>)}
            </div>
          </div>
        </div>

        <div>
          <div className="card">
            <h3 style={{ margin: '0 0 10px' }}>5. 孩子照片（主角原型）</h3>
            <div className="dropzone" onClick={() => fileRef.current?.click()}>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => {
                const f = e.target.files?.[0] || null
                if (!f) return
                if (f.size > 8 * 1024 * 1024) { toast('照片请小于 8MB'); return }
                fileToDataUrl(f).then(setPhotoDataUrl).catch(() => toast('照片读取失败'))
              }} />
              {photoDataUrl ? (
                <img src={photoDataUrl} alt="主角" />
              ) : (
                <div>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>📷</div>
                  <p style={{ margin: 0, fontSize: 14 }}>点击选择孩子照片（JPG/PNG，&lt; 8MB）</p>
                </div>
              )}
            </div>
            <p className="muted" style={{ margin: '8px 0 0', fontSize: 12 }}>
              插画会把照片卡通化，主角每页长相一致；不会直接使用真人原图。
            </p>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>
              绘图服务：{drawingReady ? (
                <span style={{ color: '#2e8b57' }}>● 已由 owner 开通</span>
              ) : (
                <span style={{ color: '#c0392b' }}>● 未开通，请联系 owner 在管理后台配置绘图服务</span>
              )}
            </p>
            {generating && (
              <>
                <div className="progress-track" style={{ marginBottom: 10 }}>
                  <div className="progress-fill" style={{ width: `${genProgress}%` }} />
                </div>
                <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>{genStage}</p>
              </>
            )}
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={generate} disabled={generating}>
              {generating ? '生成中…' : '✨ AI 生成故事书（含插画）'}
            </button>
            <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
              流程：写故事 → 生成主角定妆照 → 逐页绘制插画 → 保存有声绘本。约需 1-3 分钟，请勿关闭页面。
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  async function generate() {
    if (!heroName.trim()) { toast('先给小主角起个名字'); return }
    if (theme === 'custom' && !customTheme.trim()) { toast('在"其他"里写下你想要的主题'); return }
    if (!photoDataUrl) { toast('先选一张孩子的照片'); return }
    if (!drawingReady) { toast('绘图服务尚未开通，请联系 owner 在管理后台配置'); return }

    setGenerating(true)
    try {
      // 1) 写故事
      setGenStage(`1/${pages + 2} 正在写故事…`)
      setGenProgress(3)
      const s = await cloud.llm.writeStory({
        theme,
        customTheme: theme === 'custom' ? customTheme.trim() : undefined,
        lang,
        pages,
        heroName: heroName.trim(),
        photoId: photoId || undefined,
      })
      setStory(s)
      setGenProgress(8)

      // 2) 主角定妆照（一致性锚点）
      setGenStage(`2/${pages + 2} 正在绘制主角定妆照…`)
      const anchorDataUrl = await genHeroSheet(photoDataUrl, heroName.trim())
      const anchorId = `img_anchor_${Date.now().toString(36)}`
      await saveImage(anchorId, anchorDataUrl)
      setGenProgress(12)

      // 3) 逐页插画
      const total = s.pages.length
      for (let i = 0; i < total; i++) {
        const p = s.pages[i]
        setGenStage(`3/${pages + 2} 正在绘制第 ${i + 1}/${total} 页插画…`)
        try {
          const dataUrl = await genPageImage(anchorDataUrl, p.sceneDescription, heroName.trim())
          const imageId = `img_${Date.now().toString(36)}_${i + 1}`
          await saveImage(imageId, dataUrl)
          p.imageId = imageId
        } catch (e: any) {
          toast(`第 ${i + 1} 页绘制失败：${e?.message || '重试可单独补'}`)
        }
        setGenProgress(12 + Math.round((i + 1) / total * 78))
      }

      // 4) 保存绘本
      setGenStage(`4/${pages + 2} 正在保存绘本…`)
      setGenProgress(94)
      const book: BookMeta = {
        id: 'b_' + Date.now().toString(36),
        userId: user!.id,
        title: s.title,
        lang,
        theme,
        customTheme: theme === 'custom' ? customTheme.trim() : undefined,
        photoId: photoId || undefined,
        story: s,
        createdAt: Date.now(),
        coverImageId: s.pages[0]?.imageId || anchorId,
      }
      await cloud.books.save(book)
      setSavedBook(book)
      setGenProgress(100)
      toast('绘本已生成并保存')
    } catch (e: any) {
      toast(e?.message || '生成失败，请重试')
    } finally {
      setGenerating(false)
    }
  }
}
