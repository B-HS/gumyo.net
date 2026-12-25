import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { KLE_PRESETS } from '@entities/keyboard-studio/kle/presets'
import { decodeShareFragment, SHARE_FRAGMENT_PREFIX } from '@entities/keyboard-studio/kle/share-link'

const { showSuccess, showError } = setUpFakeToast()
const { StudioHeader } = await import('@widgets/keyboard-studio/studio-header/studio-header')

const VALID_JSON = '[["Q","W"]]'
const INVALID_JSON = 'not json {'

const renderHeader = ({ rawJson = VALID_JSON, isValid = true } = {}) => {
    const onLoadRaw = mock<(nextJson: string) => { ok: boolean }>(() => ({ ok: isValid }))
    render(
        <TooltipProvider>
            <StudioHeader rawJson={rawJson} onLoadRaw={onLoadRaw} />
        </TooltipProvider>,
    )
    return onLoadRaw
}

const selectItem = async (menu: string, item: string) => {
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: menu }), { key: 'ArrowDown' }))
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: item })))
}

const importFile = (file: File) => act(async () => fireEvent.change(screen.getByLabelText('Layout file'), { target: { files: [file] } }))

const createLayoutFile = (text: string) => new File([text], 'my.json', { type: 'application/json' })

describe('StudioHeader', () => {
    afterEach(() => mock.restore())

    test('이름은 제목 안의 홈 링크다', () => {
        renderHeader()
        const link = screen.getByRole('heading', { level: 1 }).querySelector('a')

        expect([link?.getAttribute('href'), link?.getAttribute('aria-label')]).toEqual(['/', 'Keyboard Studio'])
        expect(Array.from(link?.children ?? [], ({ textContent }) => textContent)).toEqual(['Studio', 'Keyboard Studio'])
    })

    test('프리셋을 고르면 정리한 JSON 을 넘기고 알린다', async () => {
        const onLoadRaw = renderHeader()
        const preset = KLE_PRESETS.find(({ name }) => name === 'Alice')
        await selectItem('Load preset', 'Alice')

        expect(onLoadRaw.mock.calls).toEqual([[formatKleJson(preset?.raw ?? [])]])
        expect(showSuccess.mock.calls).toEqual([['Preset loaded', { description: 'Alice' }]])
    })

    test('바른 파일을 가져오면 성공으로 알린다', async () => {
        const onLoadRaw = renderHeader()
        await importFile(createLayoutFile(VALID_JSON))

        expect(onLoadRaw.mock.calls).toEqual([[VALID_JSON]])
        expect(showSuccess.mock.calls).toEqual([['Layout imported', { description: 'my.json' }]])
    })

    test('틀린 파일은 편집기에 넣되 오류로만 알린다', async () => {
        const onLoadRaw = renderHeader({ isValid: false })
        await importFile(createLayoutFile(INVALID_JSON))

        expect(onLoadRaw.mock.calls).toEqual([[INVALID_JSON]])
        expect(showSuccess).not.toHaveBeenCalled()
        expect(showError.mock.calls).toEqual([['Layout opened with errors', { description: 'my.json' }]])
    })

    test('읽지 못한 파일은 배열을 바꾸지 않고 오류로 알린다', async () => {
        const onLoadRaw = renderHeader()
        const file = createLayoutFile(VALID_JSON)
        spyOn(file, 'text').mockRejectedValue(new Error('unreadable'))
        await importFile(file)

        expect(onLoadRaw).not.toHaveBeenCalled()
        expect(showSuccess).not.toHaveBeenCalled()
        expect(showError.mock.calls).toEqual([['Could not read the file', { description: 'my.json' }]])
    })

    test('공유 링크에는 지금 배열이 들어 있다', async () => {
        const writeText = spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
        renderHeader()
        await selectItem('Export', 'Copy share link')

        const [prefix, fragment] = String(writeText.mock.calls[0]?.[0]).split(SHARE_FRAGMENT_PREFIX)
        const decoded = decodeShareFragment(fragment ?? '')
        expect(prefix).toBe(`${window.location.origin}${window.location.pathname}`)
        expect(decoded.ok && decoded.keyboard.keys.length).toBe(2)
        expect(showSuccess.mock.calls).toEqual([['Copied share link to clipboard']])
    })

    test('틀린 배열은 공유하지 않는다', async () => {
        const writeText = spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
        renderHeader({ rawJson: INVALID_JSON })
        await selectItem('Export', 'Copy share link')

        expect(writeText).not.toHaveBeenCalled()
        expect(showError.mock.calls).toEqual([['Cannot share an invalid layout']])
    })

    test('클립보드를 쓸 수 없으면 JSON 복사가 오류로 알린다', async () => {
        spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
        renderHeader()
        await selectItem('Export', 'Copy JSON to clipboard')

        expect(showError.mock.calls).toEqual([['Clipboard is unavailable']])
    })
})
