function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/")
  const padLength = (4 - (normalized.length % 4)) % 4
  const padded = normalized + "=".repeat(padLength)

  if (typeof globalThis.atob === "function") {
    const binary = globalThis.atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new TextDecoder().decode(bytes)
  }

  const nodeBuffer = (globalThis as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer
  if (nodeBuffer) {
    return nodeBuffer.from(padded, "base64").toString("utf8")
  }

  throw new Error("No base64 decoder available")
}

export function parseJwtExpMs(token: string | null | undefined): number | null {
  if (!token || token === "undefined" || token === "null") return null
  const parts = token.split(".")
  if (parts.length !== 3 || !parts[1]) return null

  try {
    const json = decodeBase64Url(parts[1])
    const payload = JSON.parse(json) as { exp?: unknown }
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
      return null
    }
    return payload.exp * 1000
  } catch {
    return null
  }
}

export function getRemainingSessionMs(
  token: string | null | undefined,
  nowMs: number = Date.now()
): number {
  const expMs = parseJwtExpMs(token)
  if (expMs === null) return 0
  return Math.max(0, expMs - nowMs)
}

export function isTokenExpired(
  token: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  return getRemainingSessionMs(token, nowMs) <= 0
}

export function clearSessionStorage(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem("token")
  localStorage.removeItem("user")
}

export function clearSessionAndRedirect(reason: "expired" | "logged_out" = "expired"): void {
  clearSessionStorage()
  if (typeof window === "undefined") return
  const target = reason === "expired" ? "/login?reason=expired" : "/login"
  if (window.location.pathname !== "/login") {
    window.location.replace(target)
  }
}
