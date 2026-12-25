import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { toast } from 'sonner'
import { copyText } from '@shared/lib/copy-text'

const MESSAGES = { success: '복사했다', error: '복사하지 못했다' }

const writeText = spyOn(navigator.clipboard, 'writeText')
const showSuccess = spyOn(toast, 'success')
const showError = spyOn(toast, 'error')

beforeEach(() => writeText.mockResolvedValue(undefined))

afterEach(() => [writeText, showSuccess, showError].forEach((spy) => spy.mockClear()))

describe('copyText', () => {
    test('복사하면 성공을 알리고 참을 돌려준다', async () => {
        expect(await copyText('내용', MESSAGES)).toBe(true)

        expect(writeText).toHaveBeenCalledWith('내용')
        expect(showSuccess).toHaveBeenCalledWith(MESSAGES.success)
        expect(showError).not.toHaveBeenCalled()
    })

    test('실패하면 던지지 않고 오류를 알리고 거짓을 돌려준다', async () => {
        writeText.mockRejectedValue(new Error('denied'))

        expect(await copyText('내용', MESSAGES)).toBe(false)

        expect(showError).toHaveBeenCalledWith(MESSAGES.error)
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('누른 처리 안에서 다른 일을 기다리지 않고 바로 복사한다', () => {
        void copyText('내용', MESSAGES)

        expect(writeText).toHaveBeenCalledTimes(1)
    })
})
