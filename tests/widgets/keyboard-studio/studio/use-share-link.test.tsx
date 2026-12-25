import { afterEach, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import { encodeShareFragment, SHARE_FRAGMENT_PREFIX } from '@entities/keyboard-studio/kle/share-link'
import { createStudioStore } from '@widgets/keyboard-studio/studio/create-studio-store'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showSuccess, showError } = setUpFakeToast()
const { useShareLink } = await import('@widgets/keyboard-studio/studio/use-share-link')

const createShareHash = (row: string[]) => `${SHARE_FRAGMENT_PREFIX}${encodeShareFragment(parseKle([row]))}`

const setHash = (hash: string) => window.history.replaceState(null, '', `/?from=test${hash}`)

const setup = () => {
    const store = createStudioStore('[["A"]]')
    renderHook(() => useShareLink(store), { wrapper: StrictMode })
    return { store, getLegends: () => store.getDocument().keyboard?.keys.map((key) => key.labels[0]) }
}

afterEach(() => window.history.replaceState(null, '', '/'))

test('처음 연 링크는 기록 없이 한 번만 알리고 주소에서 지운다', () => {
    setHash(createShareHash(['Q', 'W']))
    const { store, getLegends } = setup()

    expect(getLegends()).toEqual(['Q', 'W'])
    expect(store.getDocument().undoStack).toEqual([])
    expect(store.getDocument().viewResetToken).toBe(1)
    expect(showSuccess.mock.calls).toEqual([['Layout loaded from share link']])
    expect(window.location.hash).toBe('')
    expect(window.location.search).toBe('?from=test')
})

test('열어 둔 화면에서 연 링크는 되돌릴 수 있다', () => {
    const { store, getLegends } = setup()
    setHash(createShareHash(['E', 'R', 'T']))
    act(() => {
        window.dispatchEvent(new Event('hashchange'))
    })

    expect(getLegends()).toEqual(['E', 'R', 'T'])
    expect(store.getDocument().undoStack).toEqual(['[["A"]]'])
    expect(showSuccess).toHaveBeenCalledTimes(1)
})

test('읽을 수 없는 링크는 배열을 그대로 두고 이유를 알린다', () => {
    setHash(`${SHARE_FRAGMENT_PREFIX}%%%`)
    const { getLegends } = setup()

    expect(getLegends()).toEqual(['A'])
    expect(showError).toHaveBeenCalledTimes(1)
    expect(showError.mock.calls[0][0]).toBe('Share link could not be loaded')
})
