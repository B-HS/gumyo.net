import { and, eq } from 'drizzle-orm'
import { normalizeEmail } from '@entities/trip/auth/accept-invites'
import { createTripFromTemplate } from '@entities/trip/trip/trip-template.repository'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@shared/trip/constants/model-example'
import { tripTemplateSchema } from '@shared/trip/lib/trip-template'
import { getDb } from '@shared/trip/server/db/client'
import { user } from '@shared/trip/server/db/schema/auth'
import { trip } from '@shared/trip/server/db/schema/trip'
import { getEnv } from '@shared/trip/server/env'

const EXIT_OK = 0
const EXIT_FAIL = 1

const run = async () => {
    const email = normalizeEmail(getEnv().SEED_OWNER_EMAIL)
    if (email.length === 0) {
        process.stderr.write('TRIP_SEED_OWNER_EMAIL 을 설정한 뒤 다시 실행하세요\n')
        return EXIT_FAIL
    }
    const db = getDb()
    const [owner] = await db.select({ id: user.id }).from(user).where(eq(user.email, email))
    if (!owner) {
        process.stdout.write(`먼저 ${email} 로 회원가입한 뒤 다시 실행하세요\n`)
        return EXIT_FAIL
    }
    const template = tripTemplateSchema.parse(MODEL_EXAMPLE_TRIP_TEMPLATE)
    const [existing] = await db
        .select({ id: trip.id })
        .from(trip)
        .where(and(eq(trip.ownerId, owner.id), eq(trip.title, template.title)))
    if (existing) {
        process.stdout.write(`이미 "${template.title}" 여행이 있어 건너뜁니다 (${existing.id})\n`)
        return EXIT_OK
    }
    const created = await createTripFromTemplate(owner.id, template)
    process.stdout.write(`모델 예시 여행을 만들었습니다: ${created.id}\n`)
    return EXIT_OK
}

if (import.meta.main) process.exit(await run())
