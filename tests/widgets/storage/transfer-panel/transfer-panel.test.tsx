import { beforeEach, describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { useStorageStore } from '@features/storage/store/storage-store'
import koMessages from '@shared/storage/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(koMessages)

const { TransferPanel } = await import('@widgets/storage/transfer-panel/transfer-panel.client')

const { addUploads, setDeleteProgress, reset } = useStorageStore.getState()

const addSamples = () =>
    addUploads([
        { id: '1', fileName: 'done.txt', progress: 100, status: 'done' },
        { id: '2', fileName: 'failed.txt', progress: 30, status: 'error' },
        { id: '3', fileName: 'sending.txt', progress: 40, status: 'uploading' },
        { id: '4', fileName: 'waiting.txt', progress: 0, status: 'pending' },
    ])

const listRows = () => screen.queryAllByRole('listitem').map(({ textContent }) => textContent)

beforeEach(reset)

describe('TransferPanel', () => {
    test('올릴 것도 지울 것도 없으면 아무것도 그리지 않는다', () => {
        expect(render(<TransferPanel />).container.childElementCount).toBe(0)
    })

    test('끝난 수와 실패 수, 줄마다의 상태를 보인다', () => {
        addSamples()
        render(<TransferPanel />)

        expect(screen.getByRole('status').textContent).toBe('업로드2 / 4실패 1')
        expect(listRows()).toEqual(['done.txt', 'failed.txt업로드 실패', 'sending.txt40%', 'waiting.txt대기 중'])
        expect(screen.getByRole('progressbar', { name: 'sending.txt' }).getAttribute('aria-valuenow')).toBe('40')
    })

    test('끝난 줄만 하나씩 지우고, 한꺼번에 지울 때 실패한 줄은 남는다', () => {
        addSamples()
        render(<TransferPanel />)
        expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
            '완료 항목 지우기',
            'done.txt 목록에서 지우기',
            'failed.txt 목록에서 지우기',
        ])

        fireEvent.click(screen.getByRole('button', { name: '완료 항목 지우기' }))
        expect(listRows()).toHaveLength(3)

        fireEvent.click(screen.getByRole('button', { name: 'failed.txt 목록에서 지우기' }))
        expect(listRows()).toEqual(['sending.txt40%', 'waiting.txt대기 중'])
    })

    test('지운 버튼의 초점은 남은 버튼으로, 남은 것이 없으면 보관함으로 간다', async () => {
        addSamples()
        render(
            <>
                <h1 tabIndex={-1} data-drive-place='content' data-drive-item-id={DRIVE_ROOT_FOLDER_ID}>
                    보관함
                </h1>
                <TransferPanel />
            </>,
        )
        const pressFocused = async (name: string) => {
            const button = screen.getByRole('button', { name })
            button.focus()
            await act(async () => button.click())
        }

        await pressFocused('완료 항목 지우기')
        expect(document.activeElement?.getAttribute('aria-label')).toBe('failed.txt 목록에서 지우기')

        await pressFocused('failed.txt 목록에서 지우기')
        expect(document.activeElement?.tagName).toBe('H1')
    })

    test('삭제하는 동안 진행을, 끝나면 결과를 보인다', () => {
        setDeleteProgress({ id: 'd', current: 3, total: 12, failed: 0 })
        render(<TransferPanel />)
        expect(screen.getByRole('status').textContent).toBe('삭제 중3 / 12')
        expect(screen.getByRole('progressbar', { name: '삭제 진행' })).toBeTruthy()

        act(() => setDeleteProgress({ id: 'd', current: 12, total: 12, failed: 0 }))
        expect(screen.getByRole('status').textContent).toBe('삭제되었습니다.')
        expect(screen.queryByRole('progressbar')).toBeNull()

        act(() => setDeleteProgress({ id: 'd', current: 12, total: 12, failed: 2 }))
        expect(screen.getByRole('status').textContent).toBe('12개 중 2개 삭제에 실패했습니다.')
    })
})
