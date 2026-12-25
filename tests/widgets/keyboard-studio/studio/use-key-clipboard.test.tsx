import { afterEach, expect, mock, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { EMPTY_CLIPBOARD_MESSAGE } from '@entities/keyboard-studio/kle/edit'
import { KEY_LIMIT_MESSAGE, MAX_KEY_COUNT } from '@entities/keyboard-studio/kle/parse'
import { changeText, selectKeys } from '@entities/keyboard-studio/kle/studio-document'
import { createStudioStore } from '@widgets/keyboard-studio/studio/create-studio-store'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showSuccess, showError } = setUpFakeToast()
const { useKeyClipboard } = await import('@widgets/keyboard-studio/studio/use-key-clipboard')

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

const setClipboard = (value: unknown) => Object.defineProperty(navigator, 'clipboard', { configurable: true, value })

const setup = () => {
    const store = createStudioStore('[["A","B","C"]]')
    store.update((current) => selectKeys(current, [0, 1]))
    const { result } = renderHook(() => useKeyClipboard(store, (edit) => store.editKeys(edit)))
    return { store, clipboard: result.current, getLegends: () => store.getDocument().keyboard?.keys.map((key) => key.labels[0]) }
}

afterEach(() => {
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard)
    else Reflect.deleteProperty(navigator, 'clipboard')
})

test('복사에 성공한 뒤에만 잘라 낸다', async () => {
    const writeText = mock(async () => undefined)
    setClipboard({ writeText })
    const { store, clipboard, getLegends } = setup()
    await clipboard.cutSelection()

    expect(writeText.mock.calls).toHaveLength(1)
    expect(getLegends()).toEqual(['C'])
    expect(store.getDocument().undoStack).toHaveLength(1)
    expect(showSuccess.mock.calls).toEqual([['Copied 2 keys']])
})

test('복사에 실패하면 키를 지우지 않는다', async () => {
    setClipboard({ writeText: () => Promise.reject(new Error('denied')) })
    const { clipboard, getLegends } = setup()
    await clipboard.cutSelection()

    expect(getLegends()).toEqual(['A', 'B', 'C'])
    expect(showError.mock.calls).toEqual([['Clipboard is unavailable']])
})

test('기다리는 동안 선택이 바뀌면 처음 고른 키를 지우고, 배열이 바뀌면 지우지 않는다', async () => {
    const pending = Promise.withResolvers<void>()
    setClipboard({ writeText: () => pending.promise })
    const [selectionChanged, layoutChanged] = [setup(), setup()]
    const cuts = [selectionChanged.clipboard.cutSelection(), layoutChanged.clipboard.cutSelection()]
    selectionChanged.store.update((current) => selectKeys(current, [2]))
    layoutChanged.store.update((current) => changeText(current, '[["X","Y"]]'))
    pending.resolve()
    await Promise.all(cuts)

    expect(selectionChanged.getLegends()).toEqual(['C'])
    expect(layoutChanged.store.getDocument().rawJson).toBe('[["X","Y"]]')
})

test('클립보드가 없으면 복사와 붙여넣기가 알린다', async () => {
    setClipboard(undefined)
    const { clipboard, getLegends } = setup()
    await clipboard.copySelection()
    await clipboard.paste()

    expect(showError.mock.calls).toEqual([['Clipboard is unavailable'], ['Clipboard is unavailable']])
    expect(getLegends()).toHaveLength(3)
})

test('붙여넣은 키를 조금 옮겨 놓고 고른다', async () => {
    setClipboard({ readText: async () => '[["Q"]]' })
    const { store, clipboard } = setup()
    await clipboard.paste()

    const { keyboard, selectedIndices } = store.getDocument()
    const [index] = selectedIndices
    expect(selectedIndices).toHaveLength(1)
    expect(keyboard?.keys[index]).toMatchObject({ x: 0.25, y: 0.25 })
    expect(keyboard?.keys[index].labels[0]).toBe('Q')
})

test('키가 없는 글과 너무 많은 키를 나눠 알린다', async () => {
    const { store, clipboard } = setup()
    const before = store.getDocument()
    setClipboard({ readText: async () => 'hello' })
    await clipboard.paste()
    setClipboard({ readText: async () => JSON.stringify([new Array(MAX_KEY_COUNT + 1).fill('')]) })
    await clipboard.paste()

    expect(showError.mock.calls).toEqual([[EMPTY_CLIPBOARD_MESSAGE], [KEY_LIMIT_MESSAGE]])
    expect(store.getDocument()).toBe(before)
})
