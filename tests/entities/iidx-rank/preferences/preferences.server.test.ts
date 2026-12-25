import { afterAll, expect, mock, test } from 'bun:test'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

const nextCache = createFakeNextCache()
mock.module('next/cache', () => nextCache.module)

const { getDisplayPreferences, saveDisplayPreferences } = await import('@entities/iidx-rank/preferences/preferences.server')

afterAll(close)

test('태그를 만료하지 않아도 저장할 때마다 새 값을 읽고 사용자의 값이 섞이지 않는다', async () => {
    const defaults = await getDisplayPreferences(USER_A)
    await getDisplayPreferences(USER_B)
    const readSaved = async (logoOpacity: number) => {
        await saveDisplayPreferences(USER_A, { versionDisplay: 'title', logoOpacity })
        return (await getDisplayPreferences(USER_A)).preferences
    }

    expect(await readSaved(30)).toEqual({ versionDisplay: 'title', logoOpacity: 30 })
    expect(await readSaved(60)).toEqual({ versionDisplay: 'title', logoOpacity: 60 })
    expect(nextCache.revalidateTag).not.toHaveBeenCalled()
    expect(await getDisplayPreferences(USER_B)).toEqual({ ...defaults, userId: USER_B })
})

test('사용자 id 가 형식에 맞지 않으면 던진다', async () => {
    await expect(getDisplayPreferences('user-1')).rejects.toThrow()
})
