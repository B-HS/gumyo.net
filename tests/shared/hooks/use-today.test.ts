import { afterEach, describe, expect, setSystemTime, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { useToday } from '@shared/hooks/use-today'

const INITIAL_TIME_ZONE = process.env.TZ
const KST_AFTER_MIDNIGHT = new Date('2026-12-24T15:30:00Z')

afterEach(() => {
    process.env.TZ = INITIAL_TIME_ZONE ?? 'UTC'
    setSystemTime()
})

describe('useToday', () => {
    test.each([
        { timeZone: 'Asia/Seoul', today: '2026-12-25' },
        { timeZone: 'UTC', today: '2026-12-24' },
        { timeZone: 'America/Los_Angeles', today: '2026-12-24' },
    ])('브라우저의 시간대로 오늘을 구한다: %p', ({ timeZone, today }) => {
        process.env.TZ = timeZone
        setSystemTime(KST_AFTER_MIDNIGHT)

        expect(renderHook(useToday).result.current).toBe(today)
    })

    test('hydration 중에는 null 이다', () => {
        process.env.TZ = 'Asia/Seoul'
        setSystemTime(KST_AFTER_MIDNIGHT)
        const values: (string | null)[] = []
        renderHook(() => values.push(useToday()), { hydrate: true })

        expect(values).toEqual([null, '2026-12-25'])
    })
})
