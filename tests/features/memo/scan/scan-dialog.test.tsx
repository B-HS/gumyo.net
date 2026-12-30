import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { ScanPage } from '@features/memo/scan/scan-page'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(memoKo)

const real = await import('@features/memo/scan/scan-page')
const createScanPicture = mock(async (page: ScanPage) => ({
    picture: new TextEncoder().encode(`${page.filter} ${page.quarters}`),
    width: 300,
    height: 400,
}))
const createScanPdf = mock(
    async (pictures: readonly { picture: Uint8Array }[]) => pictures.flatMap(({ picture }) => [picture])[0] ?? new Uint8Array(),
)
/** The canvases of the tests hold no pixels. */
mock.module('@features/memo/scan/scan-page', () => ({
    ...real,
    createScanPage: (_source: unknown, _width: number, _height: number, filter: ScanPage['filter']): ScanPage => ({
        id: crypto.randomUUID(),
        photo: document.createElement('canvas'),
        corners: real.WHOLE_PHOTO,
        filter,
        quarters: 0,
    }),
    renderScanPage: () => document.createElement('canvas'),
    createScanPicture,
}))
mock.module('@features/memo/scan/create-scan-pdf', () => ({ createScanPdf }))
mock.module('@features/memo/drawing/open-picture', () => ({ openPictureFile: async () => document.createElement('img') }))

const { ScanDialog } = await import('@features/memo/scan/scan-dialog')

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const pick = (count: number) =>
    act(async () => {
        const input = document.querySelector<HTMLInputElement>('[data-slot=file-picker-input]')!
        fireEvent.change(input, {
            target: { files: Array.from({ length: count }, (_, index) => new File(['photo'], `${index}.jpg`, { type: 'image/jpeg' })) },
        })
    })

beforeEach(() => {
    createScanPicture.mockClear()
    createScanPdf.mockClear()
})
afterEach(cleanup)

test('카메라가 없으면 사진을 골라 쪽마다 모서리와 필터를 고치고 PDF 하나로 넣는다', async () => {
    const saved: Uint8Array[] = []
    render(
        <TooltipProvider>
            <ScanDialog onSave={async (content) => void saved.push(content)} onOpenChange={() => undefined} />
        </TooltipProvider>,
    )
    expect(await screen.findByText('카메라가 없습니다')).toBeTruthy()
    await pick(2)

    const corner = await screen.findByRole('button', { name: '왼쪽 위' })
    const before = corner.style.left
    await act(async () => fireEvent.keyDown(corner, { key: 'ArrowRight' }))
    expect(Number.parseFloat(corner.style.left)).toBeGreaterThan(Number.parseFloat(before))
    await press(within(screen.getByRole('radiogroup', { name: '필터' })).getByRole('radio', { name: '흑백' }))
    await press(screen.getByRole('button', { name: '오른쪽으로 돌리기' }))
    await press(screen.getByRole('button', { name: '2쪽 고치기' }))
    expect(screen.getByRole('radio', { name: '색' }).getAttribute('aria-checked')).toBe('true')

    await press(screen.getByRole('button', { name: '2쪽 넣기' }))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(createScanPicture.mock.calls.map(([page]) => [page.filter, page.quarters])).toEqual([
        ['bw', 1],
        ['color', 0],
    ])
    expect(createScanPdf.mock.calls[0]?.[0]).toHaveLength(2)
})

test('찍은 쪽이 있으면 닫기 전에 묻는다', async () => {
    const closed = mock()
    render(
        <TooltipProvider>
            <ScanDialog onSave={async () => undefined} onOpenChange={closed} />
        </TooltipProvider>,
    )
    await pick(1)
    await press(screen.getByRole('button', { name: '이 쪽 지우기' }))
    await press(screen.getByRole('button', { name: '취소' }))
    expect(closed).toHaveBeenCalledTimes(1)
    await pick(1)
    await press(screen.getByRole('button', { name: '취소' }))
    expect(within(await screen.findByRole('alertdialog')).getByText('스캔한 것을 버릴까요?')).toBeTruthy()
    expect(closed).toHaveBeenCalledTimes(1)
})
