import { expect, test } from 'bun:test'
import { getDriveNameIssue } from '@entities/drive/drive.name'

test.each([
    ['휴가', null],
    ['.', null],
    ['a..b', null],
    ['..', 'invalid'],
    ['가'.repeat(255), null],
    ['😀'.repeat(255), null],
    ['가'.repeat(256), 'too-long'],
] as const)('hub 가 거절할 이름을 가려낸다 (%#)', (name, expected) => {
    expect(getDriveNameIssue(name)).toBe(expected)
})
