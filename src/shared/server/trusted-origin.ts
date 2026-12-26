import 'server-only'

export const isTrustedOrigin = (origin: string | null, allowedOrigins: readonly string[]) => origin !== null && allowedOrigins.includes(origin)
