import React, { useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { useCurrentUser } from "../../hooks/use-auth"
import {
  clearSessionAndRedirect,
  getRemainingSessionMs,
  isTokenExpired,
} from "../../lib/session"

const MAX_TIMEOUT_MS = 2_147_483_647

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { data: user, isPending, isError } = useCurrentUser()

  const isUnauthenticated = !isPending && (isError || !user)

  useEffect(() => {
    if (isUnauthenticated) {
      navigate("/login", { replace: true, state: { from: location } })
    }
  }, [isUnauthenticated, navigate, location])

  useEffect(() => {
    if (!user) return

    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const forceLogout = (reason: "expired" | "logged_out") => {
      if (timeoutId) clearTimeout(timeoutId)
      queryClient.clear()
      clearSessionAndRedirect(reason)
    }

    const scheduleOrExpire = () => {
      if (timeoutId) clearTimeout(timeoutId)
      const token = localStorage.getItem("token")
      if (!token || isTokenExpired(token)) {
        forceLogout("expired")
        return
      }

      const remainingMs = getRemainingSessionMs(token)
      const delay = Math.min(remainingMs, MAX_TIMEOUT_MS)
      timeoutId = setTimeout(scheduleOrExpire, delay)
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        scheduleOrExpire()
      }
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "token" && !e.newValue) {
        forceLogout("logged_out")
      }
    }

    scheduleOrExpire()
    document.addEventListener("visibilitychange", handleVisibilityOrFocus)
    window.addEventListener("focus", scheduleOrExpire)
    window.addEventListener("storage", handleStorageChange)

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus)
      window.removeEventListener("focus", scheduleOrExpire)
      window.removeEventListener("storage", handleStorageChange)
    }
  }, [user, queryClient])

  if (isPending) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-[var(--biensi-red)] border-t-transparent animate-spin" />
          <span className="text-xs text-slate-400 font-mono">Memuat sesi pengguna...</span>
        </div>
      </div>
    )
  }

  if (isUnauthenticated) return null

  return <>{children}</>
}
