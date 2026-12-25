import { describe, expect, test } from 'bun:test'
import { shouldRenderAiAssistant } from '@widgets/trip/trip-viewer/ai-entrypoint'

describe('여행 보기의 AI 도우미', () => {
    test('서버에서 AI 를 쓸 수 없으면 보이지 않는다', () => {
        expect(shouldRenderAiAssistant('member', false, 'trip-id')).toBe(false)
    })

    test('구성원이 AI 를 쓸 수 있으면 보인다', () => {
        expect(shouldRenderAiAssistant('member', true, 'trip-id')).toBe(true)
    })

    test('공유한 여행과 id 가 없는 화면에는 보이지 않는다', () => {
        expect(shouldRenderAiAssistant('public', true, 'trip-id')).toBe(false)
        expect(shouldRenderAiAssistant('member', true)).toBe(false)
    })
})
