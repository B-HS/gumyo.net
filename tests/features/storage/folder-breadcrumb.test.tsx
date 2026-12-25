import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { type FC, useState } from 'react'
import { FolderBreadcrumb } from '@features/storage/folder-breadcrumb/folder-breadcrumb'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'

const PATH = [
    { id: 'folder-1', name: 'Documents' },
    { id: 'folder-2', name: 'Trips' },
]

const renderPath = (folderId: string | null, path = PATH) => {
    const handleOpen = mock()
    render(
        <StorageProviders initialLocale='ko'>
            <FolderBreadcrumb folderId={folderId} path={path} canDrop={() => true} onOpen={handleOpen} />
        </StorageProviders>,
    )
    return { handleOpen, nav: within(screen.getByRole('navigation', { name: '현재 위치' })) }
}

test('홈부터 상위 폴더까지는 버튼이고 지금 폴더는 현재 위치다', () => {
    const { handleOpen, nav } = renderPath('folder-2')

    expect(nav.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['홈', 'Documents'])
    expect(nav.getByText('Trips').closest('[aria-current=page]')).not.toBeNull()

    fireEvent.click(nav.getByRole('button', { name: 'Documents' }))
    fireEvent.click(nav.getByRole('button', { name: '홈' }))
    expect(handleOpen.mock.calls).toEqual([['folder-1'], [null]])
})

test('경로의 폴더를 열면 초점이 현재 위치가 된 그 폴더에 남는다', async () => {
    const PathScreen: FC = () => {
        const [folderId, setFolderId] = useState<string | null>('folder-2')
        return (
            <FolderBreadcrumb folderId={folderId} path={PATH.slice(0, folderId === 'folder-2' ? 2 : 1)} canDrop={() => true} onOpen={setFolderId} />
        )
    }
    render(
        <StorageProviders initialLocale='ko'>
            <PathScreen />
        </StorageProviders>,
    )
    const button = screen.getByRole('button', { name: 'Documents' })
    button.focus()
    await act(async () => button.click())

    expect(document.activeElement?.getAttribute('aria-current')).toBe('page')
    expect(document.activeElement?.textContent).toBe('Documents')
})

test('홈에서는 홈이 현재 위치이고 누를 것이 없다', () => {
    const { nav } = renderPath(null, [])

    expect(nav.queryByRole('button')).toBeNull()
    expect(nav.getByText('홈').closest('[aria-current=page]')).not.toBeNull()
})

test('폴더 목록을 아직 받지 못했으면 홈으로 갈 수 있다', () => {
    const { nav } = renderPath('folder-2', [])

    expect(nav.getByRole('button', { name: '홈' })).toBeDefined()
})
