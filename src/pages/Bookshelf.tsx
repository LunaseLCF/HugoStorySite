import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { cloud } from '../cloud/service'
import { loadImage } from '../cloud/imagegen'
import { useAppToast } from '../App'
import type { BookMeta } from '../types'

const LANG_LABEL: Record<string, string> = { zh: '中文', th: '泰语', en: '英文' }

export default function Bookshelf() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useAppToast()
  const [books, setBooks] = useState<BookMeta[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      setBooks(await cloud.books.list())
    } catch (e: any) {
      toast(e?.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  async function del(id: string) {
    if (!confirm('删除这本绘本？此操作不可撤销。')) return
    try {
      await cloud.books.delete(id)
      toast('已删除')
      load()
    } catch (e: any) {
      toast(e?.message || '删除失败')
    }
  }

  async function cover(book: BookMeta) {
    if (!book.coverImageId) return null
    // 生成的插画存 IndexedDB；旧的真人照片存 storage。都试一遍。
    try {
      const local = await loadImage(book.coverImageId)
      if (local) return local
    } catch { /* 非 IndexedDB 图片，往下走 */ }
    try {
      return await cloud.storage.url(book.coverImageId)
    } catch {
      return null
    }
  }

  // 预取封面
  const [covers, setCovers] = useState<Record<string, string>>({})
  useEffect(() => {
    let alive = true
    books.forEach(async (b) => {
      if (b.coverImageId) {
        const u = await cover(b)
        if (alive && u) setCovers((p) => ({ ...p, [b.id]: u }))
      }
    })
    return () => { alive = false }
  }, [books])

  if (!user) return null

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="title">我的书架</h1>
          <p className="subtitle">共 {books.length} 本 · 点击翻开阅读</p>
        </div>
        <Link to="/create" className="btn btn-primary">+ 创作新绘本</Link>
      </div>

      {loading ? (
        <p className="muted">加载中…</p>
      ) : books.length === 0 ? (
        <div className="empty card">
          <div className="big">📚</div>
          <p>还没有绘本</p>
          <p className="muted">上传一张孩子照片，开始第一本。</p>
          <button className="btn btn-primary" onClick={() => navigate('/create')}>去创作 →</button>
        </div>
      ) : (
        <div className="grid">
          {books.map((b) => (
            <div key={b.id} className="book-card" onClick={() => navigate(`/read/${b.id}`)}>
              <div className="book-cover">
                {covers[b.id] ? <img src={covers[b.id]} alt="" /> : '📖'}
              </div>
              <div className="book-body">
                <h3>{b.title}</h3>
                <div className="meta">
                  {LANG_LABEL[b.lang]} · {b.story?.pages?.length ?? 0} 页 · {new Date(b.createdAt).toLocaleDateString()}
                </div>
                <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                  <button className="ctl" onClick={(e) => { e.stopPropagation(); navigate(`/read/${b.id}`) }}>翻开</button>
                  <button className="ctl" onClick={async (e) => {
                    e.stopPropagation()
                    try {
                      const url = await cloud.books.get(b.id).then((x) => {
                        const a = document.createElement('a')
                        // 演示：导出 story JSON
                        const blob = new Blob([JSON.stringify(x, null, 2)], { type: 'application/json' })
                        a.href = URL.createObjectURL(blob)
                        a.download = `${b.title}.json`
                        a.click()
                      })
                      toast('已导出')
                    } catch { toast('导出失败') }
                  }}>导出</button>
                  <button className="ctl" onClick={(e) => { e.stopPropagation(); del(b.id) }}>删除</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
