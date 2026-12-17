import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { cloud } from '../cloud/service'
import type { User } from '../types'

interface AuthCtx {
  user: User | null
  loading: boolean
  signIn: (name: string, email: string) => Promise<void>
  signInOwner: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  // mock 走 auth.signIn；真云走 cloud.otp（组件里用）
  isMock: boolean
}

const Ctx = createContext<AuthCtx>(null as any)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    cloud.auth.getSession().then((u) => {
      setUser(u)
      setLoading(false)
    })
    const off = cloud.auth.onAuthChange((u) => setUser(u))
    return off
  }, [])

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      loading,
      isMock: cloud.isMock,
      async signIn(name, email) {
        if (cloud.auth.signIn) {
          const u = await cloud.auth.signIn(name, email)
          setUser(u)
        } else {
          // 真云：调用方应走 cloud.otp；这里抛错提示
          throw new Error('当前为真云模式，请走 Email OTP 登录')
        }
      },
      async signInOwner(email, password) {
        if (!cloud.auth.signInOwner) throw new Error('当前模式不支持 owner 登录')
        const u = await cloud.auth.signInOwner(email, password)
        setUser(u)
      },
      async signOut() {
        await cloud.auth.signOut()
        setUser(null)
      },
    }),
    [user, loading],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
