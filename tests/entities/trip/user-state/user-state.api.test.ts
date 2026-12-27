import { afterEach, expect, mock, test } from 'bun:test'
import { saveDayMemo } from '@entities/trip/user-state/user-state.api'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const TRIP_ID = '3f1a2b6c-4d5e-4f70-8a9b-0c1d2e3f4a5b'
const DAY_ID = '4f1a2b6c-4d5e-4f70-8a9b-0c1d2e3f4a5b'

afterEach(() => {
    mock.restore()
})

test('메모는 화면을 떠나도 끝까지 가도록 브라우저가 바로 보낸다', async () => {
    const calls = stubHub(() => createDataResponse({ id: DAY_ID, content: ' 메모 ' }))
    await saveDayMemo(TRIP_ID, DAY_ID, ' 메모 ')

    expect(calls).toMatchObject([
        {
            method: 'PUT',
            path: `/api/trips/${TRIP_ID}/days/${DAY_ID}/memo`,
            body: { content: ' 메모 ' },
            init: { keepalive: true, credentials: 'include' },
        },
    ])
})

test('저장하지 못하면 알린다', async () => {
    stubHub(() => createErrorResponse(403, 'CONSENT_REQUIRED', 'error.forbidden'))

    await expect(saveDayMemo(TRIP_ID, DAY_ID, '메모')).rejects.toMatchObject({ code: 'CONSENT_REQUIRED' })
})
