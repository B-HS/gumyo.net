import { expect, test } from 'bun:test'
import { findDetected, readDetectedDay } from '@features/memo/detected/find-detected'

const TODAY = '2026-12-30'
const pick = (text: string) => findDetected(text).map(({ type, from, to }) => [type, text.slice(from, to)])

test('줄에서 날짜와 전화번호를 찾는다', () => {
    expect(pick('2027년 1월 5일 오후 3시에 010-1234-5678 로 전화')).toEqual([
        ['date', '2027년 1월 5일 오후 3시'],
        ['phone', '010-1234-5678'],
    ])
    expect(pick('회의 2027-01-05 14:30, 대표 1588-1234, +82 10-1234-5678')).toEqual([
        ['date', '2027-01-05 14:30'],
        ['phone', '1588-1234'],
        ['phone', '+82 10-1234-5678'],
    ])
    expect(pick('See you on Jan 5, 2027 at 3pm or tomorrow 10:30')).toEqual([
        ['date', 'Jan 5, 2027 at 3pm'],
        ['date', 'tomorrow 10:30'],
    ])
    expect(pick('1月5日(火)に会う')).toEqual([['date', '1月5日(火)']])
})

test('날짜와 전화번호가 아닌 것은 그대로 둔다', () => {
    expect(pick('내일 하자. 버전 1.2.3, 2027-13-45, 주문 20261230-0001, 합계 1,234,5678')).toEqual([])
    expect(pick('')).toEqual([])
})

test('해가 없는 날은 가까운 해로 읽는다', () => {
    expect(readDetectedDay('1월 5일', TODAY)).toEqual({ day: '2027-01-05', time: null })
    expect(readDetectedDay('12월 1일 오전 12시 5분', TODAY)).toEqual({ day: '2026-12-01', time: { hour: 0, minute: 5 } })
    expect(readDetectedDay('내일 오후 3시', TODAY)).toEqual({ day: '2026-12-31', time: { hour: 15, minute: 0 } })
    expect(readDetectedDay('2월 30일', TODAY)).toBeNull()
})
