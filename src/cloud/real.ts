// 真云实现：云服务接通 + 安装 @tencent-ai/workbuddy-cloud-sdk 后启用。
// 当前云服务资源池紧张未开通，service.ts 固定用 mock；
// 接通后：把 service.ts 的 cloud 切换为 await loadRealCloud(PUBLIC_CONFIG)，并 npm i @tencent-ai/workbuddy-cloud-sdk@dev。
//
// 内部用 /* @vite-ignore */ 动态导入 SDK：
//  - mock 阶段该文件未被引用，不进 bundle，build 零风险；
//  - 真云阶段装上 SDK 后即可正常解析。
//
// 四模块对齐 cloud-service 技能文档：
//  Auth=Email OTP(sendOtp+verifyOtp)；Database RLS 隔离(owner_id 由 DEFAULT auth.uid() 填，前端不传)；
//  Storage=userPath()+upload()+createSignedUrl()；LLM=stream:true + messages[0] 为 system + 只传 models.list() 的 id。

import type { User, Story, BookMeta, Lang, LlmPreset } from '../types'
import type { PublicConfig } from './config'
import { isOwnerEmail } from './config'
import type { CloudService, ModelOption } from './service'

export async function loadRealCloud(cfg: PublicConfig): Promise<CloudService> {
  // @ts-ignore — 动态导入 SDK，mock 阶段不进 bundle
  const sdk: any = await import('@tencent-ai/workbuddy-cloud-sdk' /* @vite-ignore */)
  const cloud = sdk.createWorkBuddyCloud({
    endpoint: cfg.endpoint,
    oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
    publishableKey: cfg.publishableKey,
  })

  const toUser = (session: any): User | null =>
    session?.user
      ? {
          id: session.user.id,
          name: session.user.name ?? '',
          email: session.user.email,
          role: isOwnerEmail(session.user.email) ? 'owner' : 'user',
        }
      : null

  // —— Auth ——
  const auth = {
    async getSession() {
      const { data, error } = await cloud.auth.getSession()
      if (error) throw new Error(error.message)
      return toUser(data)
    },
    async signOut() {
      const { error } = await cloud.auth.signOut()
      if (error) throw new Error(error.message)
    },
    async signInOwner() {
      // 真云：owner 通过邮箱 OTP（cloud.otp）登录，邮箱白名单判定 role。
      // 直接调用此方法无 OTP 会话会失败，提示走验证码流程。
      throw new Error('真云模式请用 owner 邮箱通过验证码登录')
    },
    onAuthChange(cb: (u: User | null) => void) {
      const unsub = cloud.auth.onAuthStateChange((_ev: string, session: any) => cb(toUser(session)))
      return () => unsub()
    },
  }

  // —— Email OTP ——
  const otp = {
    async send(email: string) {
      const { data, error } = await cloud.auth.sendOtp({ email })
      if (error) throw new Error(error.message)
      return { verificationId: data.verificationId, isExistingUser: data.isExistingUser }
    },
    async verify(email: string, code: string, verificationId: string, isExistingUser: boolean) {
      const { data, error } = await cloud.auth.verifyOtp({
        email,
        verificationId,
        isExistingUser,
        token: code,
      })
      if (error) throw new Error(error.message)
      const u = toUser(data)
      if (!u) throw new Error('登录失败，请重试')
      return u
    },
  }

  // —— Storage（照片）——
  const storage = {
    async uploadPhoto(file: File) {
      const session = await auth.getSession()
      if (!session) throw new Error('请先登录')
      const path = cloud.storage.userPath(session.id, `photos/${crypto.randomUUID()}`)
      const { error } = await cloud.storage.upload(path, file, { contentType: file.type })
      if (error) throw new Error(error.message)
      return path
    },
    async url(id: string) {
      const { data, error } = await cloud.storage.createSignedUrl(id, 3600)
      if (error) throw new Error(error.message)
      return data.url
    },
  }

  // —— Database（作品，RLS 隔离，不传 owner_id）——
  const books = {
    async list() {
      const { data, error } = await cloud.database.from('books').select('*').order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data || []).map((r: any) => ({
        id: r.id,
        userId: r.owner_id ?? r.user_id ?? '',
        title: r.title,
        lang: r.lang,
        theme: r.theme,
        customTheme: r.custom_theme ?? undefined,
        photoId: r.photo_id ?? undefined,
        story: r.story,
        createdAt: typeof r.created_at === 'number' ? r.created_at : Date.parse(r.created_at) || Date.now(),
        coverImageId: r.cover_image_id ?? undefined,
      })) as BookMeta[]
    },
    async save(book: BookMeta) {
      const { error } = await cloud.database.from('books').upsert(
        {
          id: book.id,
          title: book.title,
          lang: book.lang,
          theme: book.theme,
          custom_theme: book.customTheme ?? null,
          photo_id: book.photoId ?? null,
          story: book.story,
          cover_image_id: book.coverImageId ?? null,
        },
        { ignoreDuplicates: false },
      )
      if (error) throw new Error(error.message)
    },
    async get(id: string) {
      const { data, error } = await cloud.database.from('books').select('*').eq('id', id).maybeSingle()
      if (error) throw new Error(error.message)
      if (!data) return null
      const r: any = data
      return {
        id: r.id,
        userId: r.owner_id ?? r.user_id ?? '',
        title: r.title,
        lang: r.lang,
        theme: r.theme,
        customTheme: r.custom_theme ?? undefined,
        photoId: r.photo_id ?? undefined,
        story: r.story,
        createdAt: typeof r.created_at === 'number' ? r.created_at : Date.parse(r.created_at) || Date.now(),
        coverImageId: r.cover_image_id ?? undefined,
      } as BookMeta
    },
    async delete(id: string) {
      const { data, error } = await cloud.database.from('books').delete().eq('id', id).select()
      if (error) throw new Error(error.message)
      if (!data || (data as any[]).length === 0) {
        throw new Error('该绘本不存在或不属于当前账号')
      }
    },
  }

  // —— LLM（写故事）——
  // 故事生成由 owner 在后台「启用中」的 LLM 预设驱动：
  // 用预设的 model + system_prompt + temperature + max_tokens，没有启用预设则拒绝生成。
  const llm = {
    async writeStory(opts: { theme: string; customTheme?: string; lang: Lang; pages: number; heroName: string; photoId?: string }) {
      const { data: presetRows, error: pErr } = await cloud.database
        .from('llm_presets')
        .select('*')
        .eq('enabled', true)
      if (pErr) throw new Error(pErr.message)
      const preset = (presetRows || [])[0] as any
      if (!preset) throw new Error('没有可用的故事模型：请先让 owner 在「管理 LLM」后台新增并启用一个预设')
      const modelId = preset.model
      const isCustom = opts.theme === 'custom' && !!opts.customTheme?.trim()
      const themeLine = isCustom
        ? `用户自定义主题：「${opts.customTheme}」。请先分析这个主题蕴含的早教价值与适合的情节方向，把分析结论写进 theme_analysis 字段，再据此创作一本完全贴合该主题的故事（主题必须真正贯穿每一页，而非仅出现在标题）。`
        : `主题：${opts.theme}。`
      const userPrompt = `目标年龄2-3岁早教；${themeLine}主角名：${opts.heroName}；页数：${opts.pages}；语言：${opts.lang}。请按儿童绘本分页结构输出 JSON（title、theme_analysis、characters[]、pages[] 含 page/story_text/story_text_th/scene_description/characters/emotion）。`
      let raw = ''
      const req: any = {
        model: modelId,
        messages: [
          { role: 'system', content: preset.system_prompt || '你是专业的儿童绘本作家，只输出绘本故事 JSON。' },
          { role: 'user', content: userPrompt },
        ],
        stream: true,
        response_format: { type: 'json_object' },
        temperature: preset.temperature ?? 0.7,
      }
      if (preset.max_tokens) req.max_tokens = preset.max_tokens
      for await (const chunk of cloud.llm.chat.completions.create(req)) {
        const c = chunk.choices?.[0]?.delta?.content
        if (c) raw += c
      }
      const parsed = JSON.parse(raw)
      return {
        title: parsed.title,
        characters: parsed.characters || [],
        pages: (parsed.pages || []).map((p: any, i: number) => ({
          page: p.page ?? i + 1,
          storyText: p.story_text,
          storyTextTh: p.story_text_th,
          sceneDescription: p.scene_description,
          characters: p.characters || [],
          emotion: p.emotion || 'happy',
        })),
        generatedBy: `${preset.name} · ${preset.model_label || preset.model}`,
        themeAnalysis: parsed.theme_analysis || (isCustom ? `AI 已分析主题「${opts.customTheme}」并据此创作` : undefined),
        isCustomTheme: isCustom,
      } as Story
    },

    // —— LLM 预设 CRUD（owner，数据库表 llm_presets）——
    // 表: id TEXT PK, owner_id TEXT, name TEXT, model TEXT, model_label TEXT,
    //      system_prompt TEXT, temperature NUMERIC, max_tokens INT,
    //      enabled BOOLEAN, created_at/updated_at TIMESTAMPTZ
    async listPresets() {
      const { data, error } = await cloud.database.from('llm_presets').select('*')
      if (error) throw new Error(error.message)
      return (data || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        model: r.model,
        modelLabel: r.model_label,
        systemPrompt: r.system_prompt,
        temperature: r.temperature ?? 0.7,
        maxTokens: r.max_tokens ?? undefined,
        enabled: r.enabled,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })) as LlmPreset[]
    },
    async savePreset(p: LlmPreset) {
      const { error } = await cloud.database.from('llm_presets').upsert(
        {
          id: p.id,
          name: p.name,
          model: p.model,
          model_label: p.modelLabel ?? null,
          system_prompt: p.systemPrompt,
          temperature: p.temperature,
          max_tokens: p.maxTokens ?? null,
          enabled: p.enabled,
          updated_at: new Date().toISOString(),
        },
        { ignoreDuplicates: false },
      )
      if (error) throw new Error(error.message)
    },
    async deletePreset(id: string) {
      const { data, error } = await cloud.database.from('llm_presets').delete().eq('id', id).select()
      if (error) throw new Error(error.message)
      if (!data || (data as any[]).length === 0) throw new Error('预设不存在或不属于当前账号')
    },
    async listModels(): Promise<ModelOption[]> {
      const models = await cloud.llm.models.list()
      return models
        .filter((m: any) => m.disabled !== true)
        .map((m: any) => ({ id: m.id, name: m.name ?? m.id, disabled: m.disabled }))
    },
  }

  return {
    isMock: false,
    auth,
    storage,
    books,
    llm,
    otp,
  }
}
