// Gemini Nano Banana 图生图（前端直连）。
// - API key 只存本机浏览器 localStorage，不写进源码、不上传、不记录。
// - 生成的插画存 IndexedDB（12 张图几 MB，localStorage 放不下）。
// - 角色一致性：先用孩子照片生成一张卡通定妆照(anchor)，之后每页都带上它当参考图。

const LS_KEY = 'pb.gemini.key'
const LS_MODEL = 'pb.gemini.model'
const LS_ENDPOINT = 'pb.gemini.endpoint'
const DB_NAME = 'pb_imagegen'
const STORE = 'images'

// 模型名和端点都不写死，由 owner 在后台自行填写。这里只给一个开箱即用的默认占位。
export const DEFAULT_MODEL = 'gemini-2.5-flash-image'
// 端点模板：{model} 和 {key} 会被替换。owner 可改成任意兼容 generateContent 格式的服务地址。
export const DEFAULT_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}'

// key / 模型只由 owner 在管理后台配置，普通用户无法读取或更改入口。
// 注意：存在本机浏览器 localStorage，同源页面脚本仍可读到——这是"前端存 key"的固有限制，
// 真正安全需后端代理（等云服务开通）。UI 上不对普通用户暴露。
export function getApiKey(): string {
  try { return localStorage.getItem(LS_KEY) || '' } catch { return '' }
}
export function setApiKey(k: string) {
  try { k.trim() ? localStorage.setItem(LS_KEY, k.trim()) : localStorage.removeItem(LS_KEY) } catch { /* noop */ }
}
export function getModel(): string {
  try { return localStorage.getItem(LS_MODEL) || DEFAULT_MODEL } catch { return DEFAULT_MODEL }
}
export function setModel(m: string) {
  try { localStorage.setItem(LS_MODEL, m || DEFAULT_MODEL) } catch { /* noop */ }
}
export function getEndpoint(): string {
  try { return localStorage.getItem(LS_ENDPOINT) || DEFAULT_ENDPOINT } catch { return DEFAULT_ENDPOINT }
}
export function setEndpoint(v: string) {
  try { v.trim() ? localStorage.setItem(LS_ENDPOINT, v.trim()) : localStorage.removeItem(LS_ENDPOINT) } catch { /* noop */ }
}
export function hasDrawingConfig(): boolean {
  return !!getApiKey()
}

function splitDataUrl(dataUrl: string): { mime: string; b64: string } {
  const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl)
  if (m) return { mime: m[1], b64: m[2] }
  return { mime: 'image/jpeg', b64: dataUrl }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

async function callGemini(parts: any[], apiKey: string, model: string): Promise<string> {
  const url = getEndpoint()
    .replace('{model}', encodeURIComponent(model))
    .replace('{key}', encodeURIComponent(apiKey))
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    })
  } catch {
    throw new Error('连不上 Google 绘图服务，请检查网络（此站点需能访问 Google）')
  }
  if (!res.ok) {
    let msg = `绘图服务返回 ${res.status}`
    try {
      const e = await res.json()
      msg = e?.error?.message || msg
      if (res.status === 403) msg = 'API key 无效或未开通 Gemini API，请到 Google AI Studio 检查 key 和账单'
      if (res.status === 429) msg = '调用太频繁或额度用完，请稍后再试'
      if (res.status === 404) msg = '当前模型不可用，请在设置里换一个绘图模型'
    } catch { /* keep default */ }
    throw new Error(msg)
  }
  const data = await res.json()
  const part = data?.candidates?.[0]?.content?.parts?.find((p: any) => p?.inlineData?.data)
  if (!part) throw new Error('模型没有返回图片，换个场景描述或重试一次')
  return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`
}

/** 用孩子照片生成卡通定妆照（跨页一致性锚点）。key/模型由 owner 后台配置，内部读取。 */
export async function genHeroSheet(photoDataUrl: string, heroName: string): Promise<string> {
  const apiKey = getApiKey()
  const model = getModel()
  if (!apiKey) throw new Error('绘图服务尚未配置，请联系 owner 在管理后台设置绘图 key')
  const img = splitDataUrl(photoDataUrl)
  const prompt = [
    'Children picture book character design. Turn this real photo into a cute cartoon character model sheet for a 2-3 year old child.',
    `Character name: ${heroName}. Keep the same face, hair, skin tone and expression as the photo.`,
    'Show one single full-body character, front view, centered.',
    'Soft watercolor and crayon texture, warm simple colors, clean outline, white background.',
    'No text, no letters, no watermark, no multiple copies, no collage.',
  ].join(' ')
  return callGemini([
    { text: prompt },
    { inline_data: { mime_type: img.mime, data: img.b64 } },
  ], apiKey, model)
}

/** 带定妆照生成某一页插画 */
export async function genPageImage(
  heroSheetDataUrl: string,
  sceneDescription: string,
  heroName: string,
): Promise<string> {
  const apiKey = getApiKey()
  const model = getModel()
  if (!apiKey) throw new Error('绘图服务尚未配置，请联系 owner 在管理后台设置绘图 key')
  const hero = splitDataUrl(heroSheetDataUrl)
  const prompt = [
    'Children picture book illustration, one single page illustration.',
    `The main character is ${heroName}, MUST look exactly like the attached reference character sheet: same face, same hair, same clothes, same colors. Keep the character consistent.`,
    `Scene: ${sceneDescription}`,
    'For ages 2-3: warm, simple, cheerful, big clear shapes, soft watercolor and crayon texture, clean outline, limited bright colors.',
    'No text, no letters, no numbers, no speech bubbles, no watermark, no signature.',
  ].join(' ')
  return callGemini([
    { text: prompt },
    { inline_data: { mime_type: hero.mime, data: hero.b64 } },
  ], apiKey, model)
}

// —— IndexedDB 图片存储 ——
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveImage(id: string, dataUrl: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(dataUrl, id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function loadImage(id: string): Promise<string> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(id)
    req.onsuccess = () => resolve((req.result as string) || '')
    req.onerror = () => reject(req.error)
  })
}

export async function loadImages(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const id of ids) {
    try { out[id] = await loadImage(id) } catch { out[id] = '' }
  }
  return out
}
