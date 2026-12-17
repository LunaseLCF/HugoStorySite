// 云服务接入层 · 统一接口 + 工厂（上层页面只依赖这里）。
// 签名采用 RLS 风格：数据访问不传 userId，隔离由底层负责
// （真云=数据库 RLS + owner_id DEFAULT auth.uid()；mock=内部当前会话）。

import type { User, Story, BookMeta, Lang, LlmPreset } from '../types'
import { PUBLIC_CONFIG, USE_MOCK } from './config'
import { mockCloud } from './mock'

// 平台可用模型（真云=cloud.llm.models.list()；mock 返回演示模型）
export interface ModelOption {
  id: string
  name: string
  disabled?: boolean
}

// —— Auth ——
export interface AuthModule {
  getSession(): Promise<User | null>
  signOut(): Promise<void>
  onAuthChange(cb: (u: User | null) => void): () => void
  // 普通用户登录（role 恒为 user）；mock 直接登录，real 走 Email OTP
  signIn?(name: string, email: string): Promise<User>
  // owner 专用登录：邮箱白名单 + 口令（演示）/ OTP（真云）；成功才 role=owner
  signInOwner?(email: string, password: string): Promise<User>
}

// —— 照片上传（Storage）——
export interface StorageModule {
  uploadPhoto(file: File): Promise<string>
  url(id: string): Promise<string>
}

// —— 作品（Database，RLS 隔离，不传 userId）——
export interface BooksModule {
  list(): Promise<BookMeta[]>
  save(book: BookMeta): Promise<void>
  get(id: string): Promise<BookMeta | null>
  delete(id: string): Promise<void>
}

// —— 写故事（LLM，mock 用模板兜底）——
export interface LLMModule {
  writeStory(opts: {
    theme: string
    customTheme?: string   // theme='custom' 时用户自由输入的主题
    lang: Lang
    pages: number
    heroName: string
    photoId?: string
  }): Promise<Story>
  // —— LLM 预设管理（仅 owner）——
  // 真云=数据库表 llm_presets（owner-scoped）；mock=localStorage。
  listPresets(): Promise<LlmPreset[]>
  savePreset(p: LlmPreset): Promise<void>   // 新增/编辑（按 id upsert）
  deletePreset(id: string): Promise<void>
  // 拉取平台可用模型清单（真云=cloud.llm.models.list()；mock 返回演示模型）
  listModels(): Promise<ModelOption[]>
}

export interface CloudService {
  auth: AuthModule
  storage: StorageModule
  books: BooksModule
  llm: LLMModule
  isMock: boolean
  // 仅真云提供 Email OTP 登录；mock 用 auth.signIn
  otp?: {
    send(email: string): Promise<{ verificationId: string; isExistingUser: boolean }>
    verify(
      email: string,
      code: string,
      verificationId: string,
      isExistingUser: boolean,
    ): Promise<User>
  }
}

// 真云接通后：import { loadRealCloud } from './real'，并改为
//   export const cloud: CloudService = PUBLIC_CONFIG ? (await loadRealCloud(PUBLIC_CONFIG)) : mockCloud
// 当前云服务资源池紧张未开通，固定用 mock。
export const cloud: CloudService = mockCloud

export { PUBLIC_CONFIG, USE_MOCK }
