import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { render } from '@testing-library/react'
import * as resizablePanels from 'react-resizable-panels'
import type { GroupProps, PanelProps } from 'react-resizable-panels'

const realPanels = { ...resizablePanels }
const setLayout = mock((layout: Record<string, number>) => layout)
let resizeAiPanel: PanelProps['onResize']

mock.module('react-resizable-panels', () => ({
    ...realPanels,
    Group: ({ children }: GroupProps) => <div>{children}</div>,
    Panel: ({ id, children, onResize }: PanelProps) => {
        if (id === 'ai-chat-panel') resizeAiPanel = onResize
        return <div>{children}</div>
    },
    Separator: () => null,
    usePanelRef: () => ({ current: null }),
    useGroupRef: () => ({ current: { getLayout: () => ({}), setLayout } }),
}))

const { MailPanels } = await import('@widgets/mail/mail-screen/mail-panels.client')

const size = (asPercentage: number) => ({ asPercentage, inPixels: asPercentage * 10 })

const renderPanels = (isAiOpen: boolean) => {
    const onAiClose = mock()
    const createPanels = (isDetailBelow: boolean) => (
        <MailPanels list={null} detail={null} aiPanel={null} isAiOpen={isAiOpen} onAiClose={onAiClose} isDetailBelow={isDetailBelow} />
    )
    const { rerender } = render(createPanels(false))
    return { onAiClose, setDetailBelow: (isDetailBelow: boolean) => rerender(createPanels(isDetailBelow)) }
}

beforeEach(() => {
    setLayout.mockClear()
    window.localStorage.clear()
})

afterAll(() => {
    mock.module('react-resizable-panels', () => realPanels)
})

test('보기를 바꾸면 그 방향의 비율로 바꾼다', () => {
    const { setDetailBelow } = renderPanels(false)
    expect(setLayout).not.toHaveBeenCalled()

    setDetailBelow(true)
    expect(setLayout).toHaveBeenLastCalledWith({ 'mail-list-panel': 45, 'mail-detail-panel': 55 })
    setDetailBelow(false)
    expect(setLayout).toHaveBeenLastCalledWith({ 'mail-list-panel': 35, 'mail-detail-panel': 65 })
})

test('끌어서 접으면 AI 칸을 닫은 것으로 알리고, 열리는 중의 0 은 넘긴다', () => {
    const { onAiClose } = renderPanels(true)

    resizeAiPanel?.(size(0), 'ai-chat-panel', undefined)
    expect(onAiClose).not.toHaveBeenCalled()
    resizeAiPanel?.(size(0), 'ai-chat-panel', size(22))
    expect(onAiClose).toHaveBeenCalledTimes(1)
})
