// mock 实现：云服务未接通时用本地演示。
// - Auth：localStorage 记当前用户；auth.signIn 直接本地登录
// - Storage：照片读 base64 存 localStorage（仅演示，正式走真云 storage）
// - Books：localStorage，按"当前会话用户"隔离（模拟 RLS）
// - LLM：generateTemplateStory 模板兜底
import type { User, Story, BookMeta, LlmPreset } from '../types'
import type { CloudService, ModelOption } from './service'
import { isOwnerEmail, OWNER_DEMO_PASSWORD } from './config'
import { generateTemplateStory, generateCustomStory } from './story-template'

const LS_USER = 'pb.mock.user'
const LS_BOOKS = 'pb.mock.books'
const LS_PHOTOS = 'pb.mock.photos'
const LS_PRESETS = 'pb.mock.presets'
const LS_PRESETS_INIT = 'pb.mock.presets.init'

function currentUser(): User | null {
  try {
    const raw = localStorage.getItem(LS_USER)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}
function readBooks(uid: string): BookMeta[] {
  try {
    const all: BookMeta[] = JSON.parse(localStorage.getItem(LS_BOOKS) || '[]')
    return all.filter((b) => b.userId === uid)
  } catch {
    return []
  }}
function writeBooks(uid: string, arr: BookMeta[]) {
  const all: BookMeta[] = JSON.parse(localStorage.getItem(LS_BOOKS) || '[]')
  const others = all.filter((b) => b.userId !== uid)
  localStorage.setItem(LS_BOOKS, JSON.stringify([...others, ...arr]))
}
function readPhotos(): Record<string, string> {
  return JSON.parse(localStorage.getItem(LS_PHOTOS) || '{}')
}
function readPresets(): LlmPreset[] {
  // 首次初始化：seed 一个默认预设，保证演示开箱即用（owner 可编辑/删除/停用）
  if (!localStorage.getItem(LS_PRESETS_INIT)) {
    const seed: LlmPreset = {
      id: 'preset_default',
      name: '早教故事官（默认）',
      model: 'agnes-storybook',
      modelLabel: 'Agnes 绘本故事模型',
      systemPrompt: '你是专业的儿童绘本作家，为 2-3 岁早教写温暖、简单、有教育意义的故事，输出分页 JSON。',
      temperature: 0.7,
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    localStorage.setItem(LS_PRESETS, JSON.stringify([seed]))
    localStorage.setItem(LS_PRESETS_INIT, '1')
    return [seed]
  }
  try {
    return JSON.parse(localStorage.getItem(LS_PRESETS) || '[]') as LlmPreset[]
  } catch {
    return []
  }
}
function writePresets(arr: LlmPreset[]) {
  localStorage.setItem(LS_PRESETS, JSON.stringify(arr))
}

const listeners = new Set<(u: User | null) => void>()

export const mockCloud: CloudService = {
  isMock: true,

  auth: {
    async getSession() {
      return currentUser()
    },
    async signIn(name, email) {
      // 普通登录恒为 user —— owner 必须走 signInOwner（邮箱白名单 + 口令）
      const u: User = {
        id: 'mock_' + (email || name || 'user').replace(/[^a-z0-9]/gi, '_').toLowerCase(),
        name: name || email || '演示用户',
        email,
        role: 'user',
      }
      localStorage.setItem(LS_USER, JSON.stringify(u))
      listeners.forEach((f) => f(u))
      return u
    },
    async signInOwner(email, password) {
      if (!isOwnerEmail(email)) throw new Error('该邮箱不在 owner 白名单内，无权进入后台')
      if (password !== OWNER_DEMO_PASSWORD) throw new Error('owner 口令错误')
      const u: User = {
        id: 'mock_owner_' + email.replace(/[^a-z0-9]/gi, '_').toLowerCase(),
        name: 'Owner',
        email,
        role: 'owner',
      }
      localStorage.setItem(LS_USER, JSON.stringify(u))
      listeners.forEach((f) => f(u))
      return u
    },
    async signOut() {
      localStorage.removeItem(LS_USER)
      listeners.forEach((f) => f(null))
    },
    onAuthChange(cb) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
  },

  storage: {
    async uploadPhoto(file: File) {
      const dataUrl = await new Promise<string>((res, rej) => {
        const r = new FileReader()
        r.onload = () => res(r.result as string)
        r.onerror = rej
        r.readAsDataURL(file)
      })
      const id = 'photo_' + Date.now()
      const map = readPhotos()
      map[id] = dataUrl
      localStorage.setItem(LS_PHOTOS, JSON.stringify(map))
      return id
    },
    async url(id: string) {
      return readPhotos()[id] || ''
    },
  },

  books: {
    async list() {
      const u = currentUser()
      return u ? readBooks(u.id) : []
    },
    async save(book: BookMeta) {
      const arr = readBooks(book.userId)
      const i = arr.findIndex((b) => b.id === book.id)
      if (i >= 0) arr[i] = book
      else arr.unshift(book)
      writeBooks(book.userId, arr)
    },
    async get(id) {
      const u = currentUser()
      return u ? readBooks(u.id).find((b) => b.id === id) || null : null
    },
    async delete(id) {
      const u = currentUser()
      if (!u) return
      writeBooks(u.id, readBooks(u.id).filter((b) => b.id !== id))
    },
  },

  llm: {
    async writeStory(opts) {
      await new Promise((r) => setTimeout(r, 600)) // 模拟生成耗时
      // 故事生成必须读取 owner 在后台启用中的 LLM 预设 —— 预设是生成的驱动，不是摆设
      const enabled = readPresets().filter((p) => p.enabled)
      if (enabled.length === 0) {
        throw new Error('没有可用的故事模型：请先让 owner 在「管理 LLM」后台新增并启用一个预设')
      }
      const preset = enabled[0] // 取第一个启用中的预设
      let story: Story
      if (opts.theme === 'custom' && opts.customTheme?.trim()) {
        // 自定义主题：本地关键词分析 → 选骨架 → 主题织入故事
        story = generateCustomStory(opts as any).story
      } else {
        story = generateTemplateStory(opts)
      }
      // 用预设参数影响生成结果（演示模式：systemPrompt 作为故事口吻标注）
      story.generatedBy = `${preset.name} · ${preset.modelLabel || preset.model}`
      return story
    },

    // —— LLM 预设 CRUD（owner）——
    async listPresets() {
      return readPresets()
    },
    async savePreset(p: LlmPreset) {
      const arr = readPresets()
      const i = arr.findIndex((x) => x.id === p.id)
      if (i >= 0) arr[i] = { ...p, updatedAt: Date.now() }
      else arr.unshift({ ...p, createdAt: Date.now(), updatedAt: Date.now() })
      writePresets(arr)
    },
    async deletePreset(id: string) {
      writePresets(readPresets().filter((x) => x.id !== id))
    },
    async listModels(): Promise<ModelOption[]> {
      // 演示模型清单（真云=cloud.llm.models.list() 拉平台真实模型）
      return [
        { id: 'agnes-storybook', name: 'Agnes 绘本故事模型' },
        { id: 'agnes-2-5-flash', name: 'Agnes 2.5 Flash（快）' },
        { id: 'agnes-longform', name: 'Agnes 长篇叙事模型' },
        { id: 'agnes-creative', name: 'Agnes 创意写作模型' },
      ]
    },
  },
}
