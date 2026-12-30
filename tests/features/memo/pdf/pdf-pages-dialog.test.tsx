import { afterEach, expect, spyOn, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { PDFDocument } from 'pdf-lib'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { OpenedPdf } from '@entities/memo/file/open-pdf'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(memoKo)

const { PdfPagesDialog } = await import('@features/memo/pdf/pdf-pages-dialog')
const { openEditablePdf } = await import('@features/memo/pdf/edit-pdf')

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

/** Pages are drawn in a worker, which the tests have not. */
const PDF: OpenedPdf = {
    document: Object.assign(Object.create(null), { getPage: () => new Promise(() => undefined) }),
    pageCount: 2,
    close: () => undefined,
}

afterEach(cleanup)

test('쪽을 돌리고, 빈 쪽을 넣고, 지우고, 되돌린 뒤 저장한다', async () => {
    spyOn(console, 'error').mockImplementation(() => undefined)
    const document = await PDFDocument.create()
    document.addPage([200, 300])
    document.addPage([210, 300])
    const { content, pages } = await openEditablePdf(await document.save())
    const saved: Uint8Array[] = []
    render(
        <TooltipProvider>
            <PdfPagesDialog content={content} pdf={PDF} pages={pages} onSave={async (next) => void saved.push(next)} onOpenChange={() => undefined} />
        </TooltipProvider>,
    )
    const list = () => within(screen.getByRole('list', { name: 'PDF의 쪽' })).getAllByRole('listitem')
    await press(screen.getByRole('button', { name: '1쪽 오른쪽으로 돌리기' }))
    await press(screen.getByRole('button', { name: '1쪽 뒤에 빈 쪽 넣기' }))
    expect(list()).toHaveLength(3)
    await press(screen.getByRole('button', { name: '3쪽 지우기' }))
    await press(screen.getByRole('button', { name: '1쪽 지우기' }))
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '1쪽 지우기' }).disabled).toBe(true)
    await press(screen.getByRole('button', { name: '한 번 되돌리기' }))

    await press(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(saved).toHaveLength(1))
    const written = await PDFDocument.load(saved[0]!)
    expect(written.getPages().map((page) => [page.getWidth(), page.getRotation().angle])).toEqual([
        [200, 90],
        [200, 90],
    ])
})
