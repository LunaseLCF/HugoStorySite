import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { cloud } from '../cloud/service'
import { loadImage } from '../cloud/imagegen'
import { useAppToast } from '../App'
import type { BookMeta, Story } from '../types'

export default function Reader() {
  const { id } = useParams<{ id: string }>()
  const { toast } = useAppToast()
  const [book, setBook] = useState<BookMeta | null>(null)
  const [idx, setIdx] = useState(0)
  const [heroUrl, setHeroUrl] = useState('')
  const [pageImages, setPageImages] = useState<Record<number, string>>({})
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const b = await cloud.books.get(id || '')
        if (!alive) return
        setBook(b)
        // 主角照片
        // 主角照片（回退用）
        if (b?.photoId) {
          const u = await cloud.storage.url(b.photoId).catch(() => '')
          if (alive && u) setHeroUrl(u)
        }
        // 逐页插画（IndexedDB）
        const imgs: Record<number, string> = {}
        for (const p of b?.story?.pages ?? []) {
          if (p.imageId) {
            try {
              const d = await loadImage(p.imageId)
              if (d) imgs[p.page] = d
            } catch { /* 该页无插画，回退 */ }
          }
        }
        if (alive) setPageImages(imgs)
      } catch (e: any) {
        toast(e?.message || '绘本加载失败')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [id])

  const pages = useMemo<Story['pages']>(() => book?.story?.pages ?? [], [book])

  function speak() {
    if (!window.speechSynthesis) {
      toast('浏览器不支持语音')
      return
    }
    if (playing) {
      window.speechSynthesis.cancel()
      setPlaying(false)
      return
    }
    const p = pages[idx]
    if (!p) return
    const text = book?.lang === 'th' && p.storyTextTh ? p.storyTextTh : p.storyText
    const utter = new SpeechSynthesisUtterance(text || '')
    utter.lang = book?.lang === 'th' ? 'th-TH' : 'zh-CN'
    utter.rate = rate
    utter.onend = () => setPlaying(false)
    setPlaying(true)
    window.speechSynthesis.speak(utter)
  }

  function go(n: number) {
    const total = pages.length
    const next = Math.max(0, Math.min(total - 1, idx + n))
    setIdx(next)
    // 翻页时停掉朗读
    if (window.speechSynthesis) window.speechSynthesis.cancel()
    setPlaying(false)
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href)
      toast('分享链接已复制')
    } catch {
      toast(location.href)
    }
  }

  if (loading) return <div className="page"><p className="muted">加载中…</p></div>
  if (!book) {
    return (
      <div className="page">
        <div className="empty card">
          <div className="big">🔍</div>
          <p>没有找到这本绘本</p>
          <Link to="/shelf" className="btn btn-soft">返回书架</Link>
        </div>
      </div>
    )
  }

  const page = pages[idx]
  const isTh = book.lang === 'th'
  const text = isTh && page.storyTextTh ? page.storyTextTh : page.storyText

  return (
    <div className="reader">
      <div style={{ width: '100%', maxWidth: 560 }}>
        {book.customTheme && (
          <div style={{ marginBottom: 10, padding: '8px 14px', background: '#f6f3ff', border: '1px solid #d9cef5', borderRadius: 12, fontSize: 13 }}>
            ✏️ 自定义主题：「{book.customTheme}」
            {book.story?.themeAnalysis && <span className="muted"> · {book.story.themeAnalysis}</span>}
          </div>
        )}
        <div className="book-page">
          <div className="img-area">
            {pageImages[page?.page] ? (
              <img src={pageImages[page.page]} alt={`第 ${idx + 1} 页插画`} style={{ objectFit: 'cover' }} />
            ) : heroUrl ? (
              <img src={heroUrl} alt="主角" style={{ objectFit: 'cover' }} />
            ) : (
              <div style={{ fontSize: 64 }}>{'📖'}</div>
            )}
          </div>
          <div className="text">{text}</div>
        </div>

        {/* 控制 */}
        <div className="reader-nav">
          <button className="ctl" onClick={() => go(-1)} disabled={idx === 0}>← 上一页</button>
          <button className={'ctl' + (playing ? ' on' : '')} onClick={speak}>
            {playing ? '⏸ 暂停' : '▶ 朗读'}
          </button>
          <button className="ctl" onClick={() => go(1)} disabled={idx >= pages.length - 1}>下一页 →</button>
          <button className="ctl" onClick={share}>🔗 分享</button>
        </div>

        {/* 语速 */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10 }}>
          {[0.8, 1, 1.2].map((r) => (
            <button key={r} className={'ctl' + (rate === r ? ' on' : '')} onClick={() => setRate(r)}>
              {r === 0.8 ? '慢' : r === 1 ? '标准' : '快'}
            </button>
          ))}
        </div>

        {/* 圆点导航 */}
        <div className="reader-dots">
          {pages.map((_, i) => (
            <span key={i} className={'d' + (i === idx ? ' on' : '')} onClick={() => { setIdx(i); window.speechSynthesis?.cancel(); setPlaying(false) }} />
          ))}
        </div>

        <p className="muted" style={{ textAlign: 'center', marginTop: 14 }}>
          朗读使用浏览器语音（{isTh ? '泰语' : '中文'}）· 真实配音/背景乐待云服务接通
        </p>
      </div>
    </div>
  )
}
