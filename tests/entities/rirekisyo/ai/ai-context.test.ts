import { describe, expect, test } from 'bun:test'
import type { JapaneseResumeContentItem } from '@entities/japanese-resume/japanese-resume.schema'
import { AI_MESSAGE_MAX_LENGTH } from '@entities/ai/ai-conversation'
import { createDocumentInstructions } from '@entities/rirekisyo/ai/ai-context'

const DOCUMENTS: JapaneseResumeContentItem[] = [
    { id: 1, type: 'resume', title: '履歴書', data: { name: '見本 花子', photo: 'data:image/png;base64,AAAA', memo: '残す' } },
    { id: 2, type: 'cv', title: '職務経歴書', data: { name: '見本 花子', summary: '画面の開発' } },
]

const readContext = (content = '') => JSON.parse(content.replace('<resume_context>\n', '').replace('\n</resume_context>', ''))

describe('createDocumentInstructions', () => {
    test('지시문 다음에 문서를 두고 사진만 뺀다', () => {
        const [rules, documents] = createDocumentInstructions(DOCUMENTS)

        expect(rules).toContain('<resume_context> ブロックで提供される履歴書データのみを根拠にしてください')
        expect(readContext(documents)).toEqual([
            { id: 1, type: 'resume', title: '履歴書', data: { name: '見本 花子', photo: '[省略]', memo: '残す' } },
            { id: 2, type: 'cv', title: '職務経歴書', data: { name: '見本 花子', summary: '画面の開発' } },
        ])
    })

    test('hub 의 상한보다 긴 문서는 빠뜨리지 않고 나눠 보낸다', () => {
        const summary = 'あ'.repeat(AI_MESSAGE_MAX_LENGTH)
        const [, ...context] = createDocumentInstructions([{ id: 2, type: 'cv', title: '長い', data: { summary } }])

        expect(context).toHaveLength(2)
        expect(context.every(({ length }) => length <= AI_MESSAGE_MAX_LENGTH)).toBe(true)
        expect(readContext(context.join(''))[0].data.summary).toBe(summary)
    })
})
