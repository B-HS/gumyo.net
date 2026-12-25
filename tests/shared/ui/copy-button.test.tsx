import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { act, fireEvent, render } from '@testing-library/react'
import { toast } from 'sonner'
import { CopyButton } from '@shared/ui/copy-button'

const TEXT = 'https://example.com/s/sample'
const MESSAGES = { success: '링크를 복사했습니다', error: '링크를 복사하지 못했습니다' }

const showSuccess = spyOn(toast, 'success')
const showError = spyOn(toast, 'error')
const writeText = spyOn(navigator.clipboard, 'writeText')

const press = async () => {
    const { getByRole } = render(<CopyButton text={TEXT} label='링크 복사' messages={MESSAGES} />)
    await act(async () => fireEvent.click(getByRole('button', { name: '링크 복사' })))
}

afterEach(() => {
    showSuccess.mockClear()
    showError.mockClear()
})

describe('CopyButton', () => {
    test('복사하면 알린다', async () => {
        writeText.mockResolvedValueOnce(undefined)

        await press()
        expect(writeText).toHaveBeenLastCalledWith(TEXT)
        expect(showSuccess).toHaveBeenCalledWith(MESSAGES.success)
    })

    test('복사하지 못하면 오류를 알린다', async () => {
        writeText.mockRejectedValueOnce(new Error('denied'))

        await press()
        expect(showError).toHaveBeenCalledWith(MESSAGES.error)
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('복사할 것이 없어 막은 버튼은 복사하지도 알리지도 않는다', () => {
        writeText.mockClear()
        const { getByRole } = render(<CopyButton disabled text='' label='링크 복사' messages={MESSAGES} />)
        fireEvent.click(getByRole('button', { name: '링크 복사' }))

        expect(writeText).not.toHaveBeenCalled()
        expect(showSuccess).not.toHaveBeenCalled()
    })
})
