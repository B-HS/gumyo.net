import { expect, test } from 'bun:test'
import { decodeMentions, encodeMentions, findMentioned, readMentionQuery } from '@entities/memo/comment/mention-text'

const PEOPLE = [
    { id: 'u1', name: '김서연' },
    { id: 'u2', name: '김서' },
    { id: 'u3', name: 'Jun [dev]' },
]

test('부른 사람을 hub 의 링크로 적고, 긴 이름을 먼저 찾는다', () => {
    expect(encodeMentions('@김서연 님과 @김서 님, @없는사람', PEOPLE)).toBe('[@김서연](/app/u/u1) 님과 [@김서](/app/u/u2) 님, @없는사람')
})

test('링크를 친 그대로의 글로 돌려놓고, 다시 적으면 같은 글이 된다', () => {
    const text = '[@Jun \\[dev\\]](/app/u/u3) 확인해 주세요\n메일은 a@b.com'
    const decoded = decodeMentions(text)
    expect(decoded).toEqual({ text: '@Jun [dev] 확인해 주세요\n메일은 a@b.com', people: [{ id: 'u3', name: 'Jun [dev]' }] })
    expect(encodeMentions(decoded.text, decoded.people)).toBe(text)
})

test('치고 있는 이름을 찾는다', () => {
    expect(readMentionQuery('안녕 @김서', 6)).toEqual({ text: '김서', from: 3 })
    expect(readMentionQuery('a@b.com', 7)).toBeNull()
    expect(findMentioned(PEOPLE, 'dev').map(({ id }) => id)).toEqual(['u3'])
    expect(findMentioned(PEOPLE, '김서').map(({ id }) => id)).toEqual(['u1', 'u2'])
})
