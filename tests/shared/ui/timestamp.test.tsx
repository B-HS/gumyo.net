import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { Timestamp, type TimestampProps } from '@shared/ui/timestamp'

const UTC_TIME = '2026-12-24T16:30:00.000Z'

const readTime = (props: TimestampProps) => {
    const { container } = render(<Timestamp {...props} />)
    const time = container.querySelector('time')

    return { text: time?.textContent, dateTime: time?.dateTime, title: time?.getAttribute('title') ?? null }
}

describe('Timestamp', () => {
    test('받은 시각을 한국 시각으로 쓴다', () => {
        expect(readTime({ value: UTC_TIME })).toEqual({ text: '2026.12.25 01:30', dateTime: '2026-12-25T01:30:00+09:00', title: null })
    })

    test('날짜나 시각만 보이면 전체 시각을 설명으로 붙인다', () => {
        expect(readTime({ value: UTC_TIME, format: 'date' })).toMatchObject({ text: '2026.12.25', title: '2026.12.25 01:30' })
        expect(readTime({ value: UTC_TIME, format: 'time' })).toMatchObject({ text: '01:30', title: '2026.12.25 01:30' })
    })

    test('설명 앞에 글자를 더하거나 설명을 바꿀 수 있다', () => {
        expect(readTime({ value: UTC_TIME, format: 'date', titlePrefix: '갱신일' }).title).toBe('갱신일 2026.12.25 01:30')
        expect(readTime({ value: UTC_TIME, format: 'date', title: '직접 적은 설명' }).title).toBe('직접 적은 설명')
    })

    test('날짜뿐인 값에는 없는 시각을 만들지 않는다', () => {
        expect(readTime({ value: '2026-12-25' })).toEqual({ text: '2026.12.25', dateTime: '2026-12-25', title: null })
        expect(readTime({ value: '2026-12-25', titlePrefix: '정보 확인' }).title).toBe('정보 확인 2026.12.25')
    })
})
