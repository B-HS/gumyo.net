import { describe, expect, test } from 'bun:test'
import { AI_MESSAGE_MAX_LENGTH, type AiConversationMessage, appendAnswer, createAiRequestMessages } from '@entities/ai/ai-conversation'

const INSTRUCTIONS = ['지침', '자료']

const createMessages = (count: number): AiConversationMessage[] =>
    Array.from({ length: count }, (_, index) => ({ id: `m${index}`, role: index % 2 === 0 ? 'user' : 'assistant', content: `글 ${index}` }))

describe('createAiRequestMessages', () => {
    test('지침 다음에 대화를 두고 id 와 빈 글을 보내지 않는다', () => {
        const messages = createAiRequestMessages(INSTRUCTIONS, [
            { id: 'a', role: 'user', content: '질문' },
            { id: 'b', role: 'assistant', content: ' ' },
        ])

        expect(messages).toEqual([
            { role: 'system', content: '지침' },
            { role: 'system', content: '자료' },
            { role: 'user', content: '질문' },
        ])
    })

    test('hub 의 상한보다 긴 답은 앞부분만 보내고 반으로 잘린 글자를 남기지 않는다', () => {
        const messages = createAiRequestMessages(INSTRUCTIONS, [
            { id: 'a', role: 'user', content: '모두 적어줘' },
            { id: 'b', role: 'assistant', content: `${'가'.repeat(AI_MESSAGE_MAX_LENGTH - 1)}𠮷나` },
            { id: 'c', role: 'user', content: '이어서' },
        ])
        const answer = messages[3]?.content ?? ''

        expect(answer).toHaveLength(AI_MESSAGE_MAX_LENGTH)
        expect(answer).toStartWith('가'.repeat(AI_MESSAGE_MAX_LENGTH - 1))
        expect(answer.isWellFormed()).toBe(true)
        expect(messages.at(-1)?.content).toBe('이어서')
    })

    test('긴 대화는 오래된 것부터 빼고 질문으로 시작한다', () => {
        const messages = createAiRequestMessages(INSTRUCTIONS, createMessages(151))

        expect(messages).toHaveLength(99)
        expect(messages[2]).toEqual({ role: 'user', content: '글 54' })
        expect(messages.at(-1)?.content).toBe('글 150')
    })
})

test('답의 첫 조각은 새 말풍선이 되고 다음 조각은 이어 붙는다', () => {
    const [question] = createMessages(1)
    const started = appendAnswer(createMessages(1), '안', 'answer')

    expect(appendAnswer(started, '녕', 'answer')).toEqual([question, { id: 'answer', role: 'assistant', content: '안녕' }])
})
