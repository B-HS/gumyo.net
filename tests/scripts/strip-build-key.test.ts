import { expect, test } from 'bun:test'
import { stripManifest } from '@scripts/strip-build-key'

const KEY = 'c2VjcmV0'
const ACTIONS = { node: { id: { filename: 'src/entities/post/post.action.ts' } }, edge: {} }
const MANIFEST = JSON.stringify({ ...ACTIONS, encryptionKey: KEY }, null, 2)
const SCRIPT_PREFIX = 'self.__RSC_SERVER_MANIFEST='

test('JSON 에서 키만 지운다', () => {
    expect(JSON.parse(stripManifest(MANIFEST))).toEqual(ACTIONS)
})

test('스크립트에서도 키만 지우고 형식을 유지한다', () => {
    const stripped = stripManifest(`${SCRIPT_PREFIX}${JSON.stringify(MANIFEST)}`)

    expect(stripped).toStartWith(SCRIPT_PREFIX)
    expect(stripped).not.toContain(KEY)
    expect(JSON.parse(JSON.parse(stripped.slice(SCRIPT_PREFIX.length)))).toEqual(ACTIONS)
})

test('형식을 모르면 실패한다', () => {
    expect(() => stripManifest(`window.manifest=${JSON.stringify(MANIFEST)}`)).toThrow()
})
