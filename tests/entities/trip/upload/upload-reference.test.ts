import { describe, expect, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql2'
import { isUnreferencedUpload } from '@entities/trip/upload/upload-reference'
import { schema } from '@shared/trip/server/db/schema'
import { tripUpload } from '@shared/trip/server/db/schema/auth'

const db = drizzle.mock({ schema, mode: 'default' })

const FILE_NAME_PATTERN = "concat('%', substring_index(`trip_upload`.`key`, '/', -1), '%')"

const toPurgeCandidateSql = () => db.select({ id: tripUpload.id }).from(tripUpload).where(isUnreferencedUpload(db)).toSQL().sql

describe('isUnreferencedUpload', () => {
    test('업로드를 가리킬 수 있는 모든 곳을 확인한다', () => {
        const query = toPurgeCandidateSql()

        expect(query.match(/not exists/g)).toHaveLength(3)
        expect(query).toContain('`trip_booking_attachment`.`upload_id` = `trip_upload`.`id`')
        expect(query).toContain(`\`trip_booking_attachment\`.\`url\` like ${FILE_NAME_PATTERN}`)
        expect(query).toContain('`trip_user`.`banner_upload_id` = `trip_upload`.`id`')
        expect(query).toContain(`\`trip_user\`.\`banner_url\` like ${FILE_NAME_PATTERN}`)
        expect(query).toContain(`\`trip_user\`.\`image\` like ${FILE_NAME_PATTERN}`)
        expect(query).toContain(`json_search(\`trip_post\`.\`body\`, 'one', ${FILE_NAME_PATTERN}) is not null`)
    })

    test('복구할 수 있는 숨긴 게시글도 참조로 센다', () => {
        expect(toPurgeCandidateSql()).not.toContain('deleted_at')
    })
})
