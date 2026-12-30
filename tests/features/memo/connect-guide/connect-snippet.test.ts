import { expect, test } from 'bun:test'
import { CONNECT_APPS, getConnectUrl, writeSnippet } from '@features/memo/connect-guide/connect-snippet'

test('앱마다 주소가 들어가고, JSON 을 쓰는 앱의 것은 그대로 읽힌다', () => {
    for (const app of CONNECT_APPS) expect(writeSnippet(app, '토큰')).toContain(getConnectUrl())
    expect(JSON.parse(writeSnippet('vscode', '토큰')).servers.memo.headers.Authorization).toBe('Bearer ${input:memo-token}')
    expect(JSON.parse(writeSnippet('other', '토큰')).mcpServers.memo.headers.Authorization).toBe('Bearer 토큰')
    expect(writeSnippet('codex', '토큰')).not.toContain('토큰')
})
