import { expect, test } from 'bun:test'
import { parseLogPageParam } from '@features/blog/log/parse-log-page-param'

test.each([
    ['1', 1],
    ['12', 12],
    ['999999', 999_999],
])('%s 쪽을 읽는다', (value, page) => expect(parseLogPageParam(value)).toBe(page))

test.each(['0', '02', '-1', '1.5', 'abc', '', '1000000'])('%p 는 쪽 번호가 아니다', (value) => expect(parseLogPageParam(value)).toBeNull())
