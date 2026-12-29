import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { BlogImage } from '@entities/blog-image/blog-image.schema'
import { EDITOR_TOAST } from '@features/blog/editor/editor.constant'
import type { ImageLibraryGridProps } from '@features/blog/editor/image-library-grid'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { ImageLibraryGrid } = await import('@features/blog/editor/image-library-grid')
const { showSuccess } = setUpFakeToast()

const IMAGE_URL = 'https://example.com/blog/a.png'
const IMAGE: BlogImage = {
    id: 'image-1',
    r2Key: 'blog/바다 [1].png',
    url: IMAGE_URL,
    mimeType: 'image/png',
    sizeBytes: 10,
    width: 4,
    height: 3,
    createdAt: '2026-12-25T00:00:00.000Z',
}
const ESCAPED_MARKDOWN = `![바다 \\[1\\]](${IMAGE_URL})`

const renderGrid = (props: Partial<ImageLibraryGridProps> = {}) => {
    const onInsert = mock((markdown: string) => markdown)
    const onRetry = mock(() => {})
    render(
        <ImageLibraryGrid
            images={[IMAGE]}
            uploadingImages={[]}
            state='ready'
            onRetry={onRetry}
            onInsert={onInsert}
            onDelete={async () => 'deleted'}
            {...props}
        />,
    )

    return { onInsert, onRetry }
}

/** A dialog that has just closed takes the focus a moment later, which closes a menu that is already open. So the choice follows at once. */
const chooseMenu = async (name: string) => {
    await waitFor(() => {
        const isOpen = screen.queryAllByRole('menuitem').length > 0
        if (!isOpen) fireEvent.keyDown(screen.getByRole('button', { name: '바다 [1] 이미지 메뉴' }), { key: 'Enter' })
        fireEvent.click(screen.getByRole('menuitem', { name }))
    })
    await act(async () => Bun.sleep(0))
}

const confirmDelete = async (name: string) => {
    const dialog = await screen.findByRole('alertdialog')
    await act(async () => {
        fireEvent.click(within(dialog).getByRole('button', { name }))
        await Bun.sleep(20)
    })
}

test('이름의 대괄호를 이스케이프해 본문에 넣는다', async () => {
    const { onInsert } = renderGrid()
    await chooseMenu('본문에 넣기')

    expect(onInsert.mock.calls).toEqual([[ESCAPED_MARKDOWN]])
    expect(showSuccess).toHaveBeenCalledWith(EDITOR_TOAST.IMAGE_PLACED)
})

test('복사하는 마크다운도 이스케이프한다', async () => {
    const writeText = mock(async (text: string) => void text)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderGrid()
    await chooseMenu('마크다운 복사')

    expect(writeText.mock.calls).toEqual([[ESCAPED_MARKDOWN]])
})

test('쓰지 않는 그림은 한 번 확인하고 지운다', async () => {
    const onDelete = mock<ImageLibraryGridProps['onDelete']>(async () => 'deleted')
    renderGrid({ onDelete })
    await chooseMenu('삭제')
    expect(onDelete).not.toHaveBeenCalled()
    await confirmDelete('삭제')

    expect(onDelete.mock.calls).toEqual([[IMAGE.id, { force: false }]])
    expect(screen.queryByRole('alertdialog')).toBeNull()
})

test('쓰고 있는 그림은 다시 확인한 뒤에만 강제로 지운다', async () => {
    const onDelete = mock<ImageLibraryGridProps['onDelete']>(async (_id, { force }) => (force ? 'deleted' : 'inUse'))
    renderGrid({ onDelete })
    await chooseMenu('삭제')
    await confirmDelete('삭제')

    expect(onDelete.mock.calls).toEqual([[IMAGE.id, { force: false }]])
    expect(screen.getByRole('alertdialog').textContent).toContain('이 이미지를 쓰고 있습니다')
    await confirmDelete('그래도 삭제')

    expect(onDelete.mock.calls.at(-1)).toEqual([IMAGE.id, { force: true }])
    expect(screen.queryByRole('alertdialog')).toBeNull()
})

test('쓰고 있다는 확인을 취소하면 지우지 않고 다음에는 처음부터 묻는다', async () => {
    const onDelete = mock<ImageLibraryGridProps['onDelete']>(async () => 'inUse')
    renderGrid({ onDelete })
    await chooseMenu('삭제')
    await confirmDelete('삭제')
    await confirmDelete('취소')
    await chooseMenu('삭제')
    await confirmDelete('삭제')

    expect(onDelete.mock.calls).toEqual([
        [IMAGE.id, { force: false }],
        [IMAGE.id, { force: false }],
    ])
})

test('불러오는 중, 실패, 빈 상태, 올리는 중을 나눠 보인다', () => {
    const { onRetry } = renderGrid({ state: 'error' })
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    renderGrid({ state: 'loading' })
    expect(screen.getByRole('status', { name: '이미지 목록을 불러오는 중' })).toBeDefined()

    renderGrid({ images: [] })
    expect(screen.getByText('올린 이미지가 없습니다')).toBeDefined()

    renderGrid({ images: [], uploadingImages: [{ id: 'upload-1', name: 'a.png' }] })
    expect(within(screen.getByRole('list', { name: '올린 이미지' })).getByRole('status', { name: 'a.png 올리는 중' })).toBeDefined()
})
