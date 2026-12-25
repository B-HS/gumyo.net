import { expect, test } from 'bun:test'
import { createLogEntryId, createLogEntryPath, createLogPagePath } from '@shared/blog/constants/log-path'

test('첫 쪽은 /log 하나로 모은다', () => {
    expect([0, 1, 2, 12].map(createLogPagePath)).toEqual(['/log', '/log', '/log/page/2', '/log/page/12'])
})

test('로그 한 줄의 주소가 그 줄의 id 를 가리킨다', () => {
    expect(createLogEntryPath('a1')).toBe(`/log#${createLogEntryId('a1')}`)
    expect(createLogEntryId('a1')).toBe('log-a1')
})
