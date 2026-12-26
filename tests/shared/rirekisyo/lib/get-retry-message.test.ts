import { expect, test } from 'bun:test'
import { getAiFailureMessage } from '@entities/rirekisyo/ai/get-ai-failure-message'
import { ApiError } from '@shared/api/api-error'
import { getDocumentErrorMessage } from '@shared/rirekisyo/lib/get-document-error-message'

const refuse = (code: string, retryAfterSeconds?: number) => new ApiError(code, '서버 문구', { details: { retryAfterSeconds } })

test.each([getAiFailureMessage, getDocumentErrorMessage])('한도와 점검은 기다릴 시간을 일본어로 알린다', (getMessage) => {
    expect(getMessage(refuse('RATE_LIMITED', 30))).toBe('リクエストが多すぎます。30秒後にもう一度お試しください。')
    expect(getMessage(refuse('SERVICE_UNAVAILABLE', 300))).toBe('現在ご利用いただけません。5分後にもう一度お試しください。')
    expect(getMessage(refuse('SERVICE_UNAVAILABLE'))).toBe('現在ご利用いただけません。しばらくしてからもう一度お試しください。')
})
