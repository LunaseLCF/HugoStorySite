// 全局共享类型

export interface User {
  id: string
  name: string
  email?: string
  role?: 'owner' | 'user'   // owner=应用所有者，可进 LLM 管理后台
}

export interface Story {
  title: string
  characters: StoryCharacter[]
  pages: StoryPage[]
  generatedBy?: string     // 生成这本故事所用的 LLM 预设名（由 owner 在后台配置）
  themeAnalysis?: string   // AI 对自定义主题的分析（演示模式为本地关键词分析）
  isCustomTheme?: boolean  // 是否来自用户自定义主题
}

export interface StoryCharacter {
  name: string
  description: string
  species: 'human' | 'animal' | 'anthro_animal' | 'creature' | 'robot'
}

export interface StoryPage {
  page: number
  storyText: string       // 中文朗读文字（默认）
  storyTextTh?: string    // 泰语朗读文字（lang=th 时用）
  sceneDescription: string // 插画场景描述（中文给图生图）
  characters: string[]
  emotion: string
  // 生成后可回填：
  imageId?: string       // 插画在 storage 的路径/id
  audioId?: string       // 配音在 storage 的路径/id
}

export type Lang = 'zh' | 'th' | 'en'

export interface BookMeta {
  id: string
  userId: string
  title: string
  lang: Lang
  theme: string
  customTheme?: string   // theme='custom' 时用户自定义主题原文
  photoId?: string       // 主角照片 storage id
  story: Story
  createdAt: number
  coverImageId?: string
}

export interface BookList {
  books: BookMeta[]
}

// LLM 预设（owner 管理，故事生成时读取"启用中"的预设）
export interface LlmPreset {
  id: string
  name: string                 // 显示名，如"圣诞故事官"
  model: string                // 平台可用模型 id（来自 cloud.llm.models.list()）
  modelLabel?: string          // 模型显示名
  systemPrompt: string         // 系统提示词
  temperature: number          // 采样温度
  maxTokens?: number          // 最大输出字数（可选）
  enabled: boolean            // 是否启用
  createdAt: number
  updatedAt: number
}

export const THEMES: Record<string, { label: string; desc: string }> = {
  xmas: { label: '圣诞奇遇', desc: '雪地、圣诞树、礼物、雪人' },
  share: { label: '分享与友谊', desc: '学会分享、交朋友' },
  color: { label: '认识颜色', desc: '红绿蓝黄白等基础色' },
  count: { label: '数数与形状', desc: '1/2/3 数数 + 基础形状' },
  animal: { label: '动物朋友', desc: '和可爱动物伙伴冒险' },
}
