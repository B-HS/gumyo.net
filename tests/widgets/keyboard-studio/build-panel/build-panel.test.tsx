import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { findPreset, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

const { showSuccess } = setUpFakeToast()
const { BuildPanel } = await import('@widgets/keyboard-studio/build-panel/build-panel')

const createPresetKeyboard = (name: string) => {
    const keyboard = parseKle(findPreset('ansi-60').raw)
    return { ...keyboard, meta: { ...keyboard.meta, name, author: 'Ada' } }
}

const downloads: { blob: Blob; fileName: string }[] = []
const createObjectUrl = spyOn(URL, 'createObjectURL')
const clickAnchor = spyOn(HTMLAnchorElement.prototype, 'click')

beforeEach(() => {
    downloads.length = 0
    let lastBlob = new Blob()
    createObjectUrl.mockImplementation((blob) => {
        if (blob instanceof Blob) lastBlob = blob
        return 'blob:test'
    })
    clickAnchor.mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push({ blob: lastBlob, fileName: this.download })
    })
})

afterEach(() => {
    createObjectUrl.mockReset()
    clickAnchor.mockReset()
})

test('배선도와 묶음을 옛 앱과 같은 이름과 형식으로 내려받는다', async () => {
    render(<BuildPanel keyboard={createPresetKeyboard('Alpha')} onSaveMeta={mock()} />)

    fireEvent.click(screen.getByRole('button', { name: 'wiring-diagram.svg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Download project bundle (.zip)' }))

    await waitFor(() => expect(downloads).toHaveLength(2))
    expect(downloads.map(({ blob, fileName }) => [fileName, blob.type])).toEqual([
        ['wiring-diagram.svg', 'image/svg+xml'],
        ['keyboard-project.zip', 'application/zip'],
    ])
    expect(showSuccess.mock.calls).toEqual([['Downloaded wiring-diagram.svg'], ['Downloaded project bundle']])
})

test('키가 없으면 안내를 보이고 범례와 내려받기를 끈다', () => {
    render(<BuildPanel keyboard={makeKeyboard([])} onSaveMeta={mock()} />)

    expect(screen.getByText('No wiring diagram')).toBeTruthy()
    expect(screen.getByText('No keycaps in this layout')).toBeTruthy()
    expect(screen.queryByText('Rotary encoder')).toBeNull()
    expect(screen.getByRole('button', { name: 'wiring-diagram.svg' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Download project bundle (.zip)' }).hasAttribute('disabled')).toBe(true)
})

test('배열 정보는 바뀐 것이 있을 때만 저장하고 다른 정보는 그대로 넘긴다', async () => {
    const handleSaveMeta = mock()
    const keyboard = createPresetKeyboard('Alpha')
    render(<BuildPanel keyboard={keyboard} onSaveMeta={handleSaveMeta} />)
    const saveButton = screen.getByRole('button', { name: 'Save metadata' })
    expect(saveButton.hasAttribute('disabled')).toBe(true)

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Beta' } })
    await waitFor(() => expect(saveButton.hasAttribute('disabled')).toBe(false))
    fireEvent.click(saveButton)

    await waitFor(() => expect(handleSaveMeta).toHaveBeenCalledTimes(1))
    expect(handleSaveMeta.mock.calls[0]).toEqual([{ ...keyboard.meta, name: 'Beta' }])
})

test('새 배열을 받으면 칸을 새 값으로 바꾸고 배열의 키만 바뀌면 치던 글을 남긴다', async () => {
    const keyboard = createPresetKeyboard('Alpha')
    const { rerender } = render(<BuildPanel keyboard={keyboard} onSaveMeta={mock()} />)
    const nameInput = screen.getByLabelText<HTMLInputElement>('Name')
    fireEvent.change(nameInput, { target: { value: 'Draft' } })

    rerender(<BuildPanel keyboard={{ meta: { ...keyboard.meta }, keys: keyboard.keys.slice(1) }} onSaveMeta={mock()} />)
    expect(nameInput.value).toBe('Draft')

    rerender(<BuildPanel keyboard={createPresetKeyboard('Gamma')} onSaveMeta={mock()} />)
    await waitFor(() => expect(nameInput.value).toBe('Gamma'))
    expect(screen.getByRole('button', { name: 'Save metadata' }).hasAttribute('disabled')).toBe(true)
})
