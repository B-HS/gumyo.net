import { expect, test } from 'bun:test'
import { describeApiPermission, summarizeApiPermissions } from '@features/gumyo/api-permission/api-permission-label'

test('권한을 우리말로 부르고, 모두의 것을 다루는 권한은 따로 표시한다', () => {
    expect(describeApiPermission('own:mail:send')).toBe('메일 보내기')
    expect(describeApiPermission('all:post:write')).toBe('[관리] 글 쓰기')
    expect(describeApiPermission('all:memo:release')).toBe('[관리] 메모 앱 올리기')
})

test('화면이 모르는 이름은 hub 가 준 대로 보인다', () => {
    expect(describeApiPermission('own:camera:zoom')).toBe('camera zoom')
})

test('표에는 두 개까지 적고 나머지는 수로 적는다', () => {
    expect(summarizeApiPermissions(['own:drive:read'])).toBe('파일 읽기')
    expect(summarizeApiPermissions(['own:drive:read', 'own:drive:write'])).toBe('파일 읽기, 파일 쓰기')
    expect(summarizeApiPermissions(['own:drive:read', 'own:drive:write', 'own:drive:delete'])).toBe('파일 읽기, 파일 쓰기 외 1개')
})
