import { expect, mock, test } from 'bun:test'
import { addKey, deleteSelection } from '@entities/keyboard-studio/kle/edit'
import { KEY_LIMIT_MESSAGE, MAX_KEY_COUNT } from '@entities/keyboard-studio/kle/parse'
import { changeText, selectKeys } from '@entities/keyboard-studio/kle/studio-document'
import { createStudioStore } from '@widgets/keyboard-studio/studio/create-studio-store'

test('바뀐 문서를 바로 돌려주고 바뀔 때만 알린다', () => {
    const store = createStudioStore('[["A","B"]]')
    const listener = mock()
    const unsubscribe = store.subscribe(listener)

    store.update((current) => current)
    expect(listener).not.toHaveBeenCalled()

    store.update((current) => selectKeys(current, [1]))
    expect(store.getDocument().selectedIndices).toEqual([1])
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    expect(store.editKeys(deleteSelection)).toBeNull()
    expect(store.getDocument().keyboard?.keys.map((key) => key.labels[0])).toEqual(['A'])
    expect(listener).toHaveBeenCalledTimes(1)
})

test('아직 읽지 않은 글을 먼저 읽고 편집한다', () => {
    const store = createStudioStore('[["A"]]')
    store.update((current) => changeText(current, '[["A","B","C"]]'))

    expect(store.editKeys(addKey)).toBeNull()
    expect(store.getDocument().keyboard?.keys).toHaveLength(4)
})

test('상한을 넘는 편집은 이유를 돌려주고 문서를 그대로 둔다', () => {
    const store = createStudioStore(JSON.stringify([new Array(MAX_KEY_COUNT).fill('')]))
    const before = store.getDocument()

    expect(store.editKeys(addKey)).toBe(KEY_LIMIT_MESSAGE)
    expect(store.getDocument()).toBe(before)
})
