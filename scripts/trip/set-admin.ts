import { eq } from 'drizzle-orm'
import { normalizeEmail } from '@entities/trip/auth/accept-invites'
import { isEmailVerificationEnabled } from '@entities/trip/auth/email-verification'
import { USER_ROLE } from '@shared/constants/auth'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { getDb } from '@shared/trip/server/db/client'
import { user } from '@shared/trip/server/db/schema/auth'
import { getEnv } from '@shared/trip/server/env'

const EXIT_OK = 0
const EXIT_FAIL = 1

const fail = (message: string) => {
    process.stderr.write(`${message}\n`)
    return EXIT_FAIL
}

const succeed = (message: string) => {
    process.stdout.write(`${message}\n`)
    return EXIT_OK
}

const setAdmin = async (email: string) => {
    if (email.length === 0) return fail('사용법: bun run admin:set:trip <email>')

    const db = getDb()
    const [target] = await db.select({ id: user.id, role: user.role, emailVerified: user.emailVerified }).from(user).where(eq(user.email, email))
    if (!target) return fail(`${email} 로 가입한 사용자를 찾을 수 없습니다`)
    if (isAdminRole(target.role)) return succeed(`이미 관리자입니다: ${email}`)
    if (!target.emailVerified && isEmailVerificationEnabled(getEnv())) return fail(`${email} 은 아직 이메일을 확인하지 않은 계정입니다`)

    await db.update(user).set({ role: USER_ROLE.ADMIN }).where(eq(user.id, target.id))
    return succeed(`관리자로 지정했습니다: ${email}`)
}

if (import.meta.main) process.exit(await setAdmin(normalizeEmail(process.argv[2] ?? '')))
