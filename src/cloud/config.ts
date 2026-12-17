// 云服务配置占位。
//
// 现状：云服务资源池紧张，尚未开通。此处留占位，前端跑 mock 模式演示。
// 开通后：把 workbuddy_cloud_service activate 返回的 publicConfig 填进下面，
//   并把 USE_MOCK 置为 false，前端即接真云（登录/存作品/传照片/AI生成）。
//
// 注意：endpoint / publishableKey / oauthRelayBaseUrl 一律取自 publicConfig，
// 绝不硬编码域名、绝不从 location 猜（服务端做精确 Origin 校验）。

export interface PublicConfig {
  resourceId: string
  endpoint: string
  oauthRelayBaseUrl: string
  publishableKey: string
}

// —— 未开通：占位空值 ——
// 开通后替换为真实 publicConfig（示例结构见注释）：
// export const PUBLIC_CONFIG: PublicConfig = {
//   resourceId: 'xxxx',
//   endpoint: 'https://kid-storybook-xxxx.workbuddy.link',
//   oauthRelayBaseUrl: 'https://xxxx-relay.workbuddy.link',
//   publishableKey: 'pk_xxxx',
// }
export const PUBLIC_CONFIG: PublicConfig | null = null

// 是否用本地 mock（云服务未接通时 true；接通后 false）
export const USE_MOCK = PUBLIC_CONFIG === null

// Owner（应用所有者）白名单 —— 只有 owner 能进 LLM 管理后台。
// 无论演示/真云：登录邮箱在白名单内才算 owner（严格，不再人人 owner）。
export const OWNER_EMAILS = ['owner@example.com', 'owner@kidstorybook.com']

// 演示模式 owner 登录口令。真云模式改用邮箱 OTP，口令不生效。
// 口令从环境变量读取，绝不写进源码/公开仓库。
// 本地开发：在 .env.local 里设 VITE_OWNER_PASSWORD=你的口令（.env.local 已被 git 忽略）。
// 线上公开部署：不要设该变量 —— 未设时 owner 登录不可用（安全默认）。
export const OWNER_DEMO_PASSWORD = (import.meta.env.VITE_OWNER_PASSWORD as string | undefined) || ''

export function isOwnerEmail(email?: string) {
  if (!email) return false
  return OWNER_EMAILS.includes(email.trim().toLowerCase())
}
