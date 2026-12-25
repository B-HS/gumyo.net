import { expect, test } from 'bun:test'
import { parsePostId } from '@entities/post/parse-post-id'

test('hub 가 받는 범위의 번호만 읽는다', () => {
    expect(['7', '2147483647', '2147483648', String(Number.MAX_SAFE_INTEGER), '041', 'abc'].map(parsePostId)).toEqual([
        7,
        2_147_483_647,
        null,
        null,
        null,
        null,
    ])
})
