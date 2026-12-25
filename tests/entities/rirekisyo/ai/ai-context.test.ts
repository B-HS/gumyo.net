import { describe, expect, test } from 'bun:test'
import type { JapaneseResumeContentItem } from '@entities/japanese-resume/japanese-resume.schema'
import { AI_MESSAGE_MAX_LENGTH, type AiConversationMessage, appendAnswer, buildAiMessages } from '@entities/rirekisyo/ai/ai-context'

const DOCUMENTS: JapaneseResumeContentItem[] = [
    { id: 1, type: 'resume', title: '履歴書', data: { name: '見本 花子', photo: 'data:image/png;base64,AAAA', memo: '残す' } },
    { id: 2, type: 'cv', title: '職務経歴書', data: { name: '見本 花子', summary: '画面の開発' } },
]
const QUESTION: AiConversationMessage = { id: 'q', role: 'user', content: '資格は?' }

const readContext = (content = '') => JSON.parse(content.replace('<resume_context>\n', '').replace('\n</resume_context>', ''))

describe('buildAiMessages', () => {
    test('지시문, 문서, 대화 순서로 보내고 사진만 뺀다', () => {
        const messages = buildAiMessages(DOCUMENTS, [QUESTION])

        expect(messages.map(({ role }) => role)).toEqual(['system', 'system', 'user'])
        expect(messages[0]?.content).toContain('<resume_context> ブロックで提供される履歴書データのみを根拠にしてください')
        expect(readContext(messages[1]?.content)).toEqual([
            { id: 1, type: 'resume', title: '履歴書', data: { name: '見本 花子', photo: '[省略]', memo: '残す' } },
            { id: 2, type: 'cv', title: '職務経歴書', data: { name: '見本 花子', summary: '画面の開発' } },
        ])
        expect(messages[2]).toEqual({ role: 'user', content: '資格は?' })
    })

    test('hub 의 상한보다 긴 문서는 빠뜨리지 않고 나눠 보낸다', () => {
        const summary = 'あ'.repeat(AI_MESSAGE_MAX_LENGTH)
        const messages = buildAiMessages([{ id: 2, type: 'cv', title: '長い', data: { summary } }], [QUESTION])
        const context = messages.slice(1, -1).map(({ content }) => content)

        expect(context).toHaveLength(2)
        expect(context.every(({ length }) => length <= AI_MESSAGE_MAX_LENGTH)).toBe(true)
        expect(readContext(context.join(''))[0].data.summary).toBe(summary)
    })

    test('긴 대화는 오래된 것부터 빼고 질문으로 시작한다', () => {
        const conversation = Array.from({ length: 120 }, (_, index): AiConversationMessage[] => [
            { id: `q${index}`, role: 'user', content: `질문 ${index}` },
            { id: `a${index}`, role: 'assistant', content: `답 ${index}` },
        ]).flat()
        const messages = buildAiMessages(DOCUMENTS, [...conversation, QUESTION])

        expect(messages.length).toBeLessThanOrEqual(100)
        expect(messages[2]?.role).toBe('user')
        expect(messages.at(-1)?.content).toBe('資格は?')
    })
})

test('답의 첫 조각은 새 말풍선이 되고 다음 조각은 이어 붙는다', () => {
    const started = appendAnswer([QUESTION], '簿記', 'a')
    expect(appendAnswer(started, '2級', 'a')).toEqual([QUESTION, { id: 'a', role: 'assistant', content: '簿記2級' }])
})
