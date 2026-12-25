import { expect, test } from 'bun:test'
import { getAge, getAgeFromEraDate, toDateInputValue, toJapaneseEraDate, toWesternYear } from '@shared/rirekisyo/lib/japanese-era'

test.each([
    [new Date(2019, 4, 1), '令和1', '5', '1'],
    [new Date(2019, 3, 30), '平成31', '4', '30'],
    [new Date(1989, 0, 7), '昭和64', '1', '7'],
    [new Date(1926, 11, 24), '大正15', '12', '24'],
    [new Date(1867, 0, 1), '1867', '1', '1'],
])('%p 의 연호는 %s 이다', (date, eraYear, month, day) => {
    expect(toJapaneseEraDate(date)).toEqual({ eraYear, month, day })
})

test('저장한 연호를 서기로 읽고 다른 글자는 읽지 않는다', () => {
    expect(toWesternYear('平成6')).toBe(1994)
    expect(toWesternYear('令和 8')).toBe(2026)
    expect(toWesternYear('1994')).toBeNull()
    expect(toWesternYear('')).toBeNull()
})

test('나이는 생일이 지난 뒤에 는다', () => {
    const birthday = new Date(1994, 3, 2)

    expect(getAge(birthday, new Date(2026, 3, 1))).toBe(31)
    expect(getAge(birthday, new Date(2026, 3, 2))).toBe(32)
    expect(getAgeFromEraDate('平成6', '4', '2', new Date(2026, 11, 25))).toBe(32)
    expect(getAgeFromEraDate('平成6', '', '2')).toBeNull()
    expect(getAgeFromEraDate('1994', '4', '2')).toBeNull()
})

test('날짜 입력칸의 값은 두 자리로 맞춘다', () => {
    expect(toDateInputValue('平成6', '4', '2')).toBe('1994-04-02')
    expect(toDateInputValue('', '4', '2')).toBeNull()
})
