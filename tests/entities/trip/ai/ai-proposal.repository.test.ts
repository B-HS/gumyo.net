import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { tripAiProposal } from '@shared/trip/server/db/schema/ai'
import { trip, tripDay, tripScheduleItem, tripScheduleKind } from '@shared/trip/server/db/schema/trip'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'

const TRIP_ID = 'trip'
const USER_ID = 'user'
const PROPOSAL_ID = 'proposal'
const DAY_ID = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1a'
const ITEM_ID = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1b'
const KIND_ID = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1c'

const db = createFakeTripDb()
const assertTripAccess = mock(async () => 'editor')
const detail = {
    revision: 3,
    updatedAt: '2026-01-01T00:00:00.000Z',
    scheduleKinds: [{ id: KIND_ID, label: '식사' }],
    bookings: [],
    days: [
        {
            id: DAY_ID,
            dayIndex: 4,
            date: '2026-01-01',
            shortLabel: '1일',
            title: '첫날',
            facts: [],
            routes: [],
            notes: [],
            scheduleItems: [{ id: ITEM_ID, timeLabel: '10:00', title: '옛 제목', note: null, kindId: KIND_ID }],
        },
    ],
}
void mock.module('@shared/trip/server/db/client', () => ({ getDb: db.getDb }))
void mock.module('@entities/trip/trip/trip.access', () => ({ assertTripAccess, getTripDetailForUser: async () => ({ role: 'editor', detail }) }))

const { applyAiProposal, decideAiProposal, parseAiAnswer, readAiTripContext } = await import('@entities/trip/ai/ai-proposal.repository')

const storeProposal = (values: Record<string, unknown> = {}) =>
    db.store(tripAiProposal, [
        {
            id: PROPOSAL_ID,
            userId: USER_ID,
            tripId: TRIP_ID,
            status: 'approved',
            baseTripRevision: 3,
            leaseExpiresAt: null,
            changes: [{ operation: 'update', dayIndex: 0, itemId: ITEM_ID, title: '새 제목' }],
            ...values,
        },
    ])

const getStatus = () => db.read(tripAiProposal)[0]?.status
const getTitles = () => db.read(tripScheduleItem).map((row) => row.title)

beforeEach(() => {
    storeProposal()
    db.store(trip, [{ id: TRIP_ID, revision: 3 }])
    db.store(tripDay, [{ id: DAY_ID, tripId: TRIP_ID }])
    db.store(tripScheduleKind, [{ id: KIND_ID, tripId: TRIP_ID }])
    db.store(tripScheduleItem, [{ id: ITEM_ID, dayId: DAY_ID, title: '옛 제목' }])
    assertTripAccess.mockReset()
})

describe('제안 적용', () => {
    test('승인한 제안을 일정에 쓴다', async () => {
        expect(await applyAiProposal(USER_ID, PROPOSAL_ID)).toEqual({ status: 'applied', tripId: TRIP_ID })
        expect(getTitles()).toEqual(['새 제목'])
        expect(getStatus()).toBe('applied')
    })

    test('답을 만드는 동안 여행이 바뀌었으면 거절한다', async () => {
        storeProposal({ baseTripRevision: 2 })

        await expect(applyAiProposal(USER_ID, PROPOSAL_ID)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED', message: 'error.aiProposalStale' })
        expect(getTitles()).toEqual(['옛 제목'])
        expect(getStatus()).toBe('approved')
    })

    test('일정을 읽은 뒤에 바뀐 것도 거절한다', async () => {
        db.store(trip, [{ id: TRIP_ID, revision: 4 }])
        storeProposal({ baseTripRevision: null })

        await expect(applyAiProposal(USER_ID, PROPOSAL_ID)).rejects.toMatchObject({ message: 'error.aiProposalStale' })
        expect(getTitles()).toEqual(['옛 제목'])
    })

    test.each([
        ['pending', null, 'error.aiProposalApprovalRequired'],
        ['rejected', null, 'error.aiProposalApprovalRequired'],
        ['applying', new Date(Date.now() + 60_000), 'error.aiProposalAlreadyDecided'],
    ])('%s 상태는 적용하지 않는다', async (status, leaseExpiresAt, message) => {
        storeProposal({ status, leaseExpiresAt })

        await expect(applyAiProposal(USER_ID, PROPOSAL_ID)).rejects.toMatchObject({ message })
        expect(getTitles()).toEqual(['옛 제목'])
    })

    test('끝내지 못한 옛 적용은 임대가 끝나면 다시 할 수 있다', async () => {
        storeProposal({ status: 'applying', leaseExpiresAt: new Date(0) })
        await applyAiProposal(USER_ID, PROPOSAL_ID)

        expect(getStatus()).toBe('applied')
    })

    test.each([
        ['없는 일자', { operation: 'delete', dayIndex: 4, itemId: ITEM_ID }],
        ['없는 일정', { operation: 'delete', dayIndex: 0, itemId: 'unknown' }],
        ['없는 종류', { operation: 'add', dayIndex: 0, timeLabel: '1', title: 'x', kindId: 'unknown' }],
    ])('%s를 가리키는 변경은 쓰지 않는다', async (_, change) => {
        storeProposal({ changes: [change] })

        await expect(applyAiProposal(USER_ID, PROPOSAL_ID)).rejects.toMatchObject({ message: 'error.aiProposalUnreadable' })
        expect(getTitles()).toEqual(['옛 제목'])
    })
})

describe('권한', () => {
    test.each([
        ['적용', () => applyAiProposal('other', PROPOSAL_ID)],
        ['결정', () => decideAiProposal('other', PROPOSAL_ID, 'reject')],
    ])('남의 제안은 없는 것으로 답한다: %s', async (_, run) => {
        await expect(run()).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'error.aiProposalNotFound' })
        expect(getStatus()).toBe('approved')
    })

    test('편집 권한이 없으면 승인도 거절도 적용도 하지 못한다', async () => {
        assertTripAccess.mockRejectedValue(new ApiError('FORBIDDEN'))
        storeProposal({ status: 'pending' })

        await expect(decideAiProposal(USER_ID, PROPOSAL_ID, 'approve')).rejects.toMatchObject({ code: 'FORBIDDEN' })
        await expect(decideAiProposal(USER_ID, PROPOSAL_ID, 'reject')).rejects.toMatchObject({ code: 'FORBIDDEN' })
        await expect(applyAiProposal(USER_ID, PROPOSAL_ID)).rejects.toMatchObject({ code: 'FORBIDDEN' })
        expect(getStatus()).toBe('pending')
    })
})

test('한 번 정한 제안은 다시 정하지 못한다', async () => {
    storeProposal({ status: 'pending' })

    expect(await decideAiProposal(USER_ID, PROPOSAL_ID, 'reject')).toEqual({ status: 'rejected' })
    await expect(decideAiProposal(USER_ID, PROPOSAL_ID, 'approve')).rejects.toMatchObject({ message: 'error.aiProposalAlreadyDecided' })
})

test('문맥은 읽은 때의 revision, 고를 수 있는 종류, 적용할 때와 같은 일자 번호를 준다', async () => {
    const { base, context } = await readAiTripContext(USER_ID, TRIP_ID)

    expect(base).toEqual({ revision: 3, updatedAt: detail.updatedAt })
    expect(context.kinds).toEqual([{ id: KIND_ID, label: '식사' }])
    expect(context.days[0]?.dayIndex).toBe(0)
})

describe('답 해석', () => {
    test('글 사이의 JSON 을 읽고 긴 값을 자른다', () => {
        const change = { operation: 'add', dayIndex: 0, timeLabel: '10:00', title: 'x'.repeat(300), note: null, kindId: KIND_ID, itemId: null }

        expect(parseAiAnswer('proposal', `Here:\n${JSON.stringify({ changes: [change] })}\nDone`)).toEqual([
            { operation: 'add', dayIndex: 0, timeLabel: '10:00', title: 'x'.repeat(200), note: null, kindId: KIND_ID },
        ])
        expect(parseAiAnswer('question', '답')).toBeNull()
    })

    test.each(['', 'no json', '{"changes": [', '{"changes":[{"operation":"add","dayIndex":0}]}', '{"changes":[{"operation":"move","dayIndex":0}]}'])(
        '적용할 수 없는 답은 정해 둔 코드로 거절한다: %p',
        (text) => {
            expect(() => parseAiAnswer('proposal', text)).toThrow(/^error\.ai(JobFailed|ProposalUnreadable)$/)
        },
    )
})
