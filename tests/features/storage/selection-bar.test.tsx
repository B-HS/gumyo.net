import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { SelectionBar } from '@features/storage/selection-bar/selection-bar'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'

const listActions = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))

test('받은 동작만 보이고 누르면 그 동작을 한다', () => {
    const handlers = { onClear: mock(), onDownload: mock(), onRename: mock(), onMove: mock(), onDelete: mock() }
    render(
        <StorageProviders initialLocale='ko'>
            <SelectionBar count={1} {...handlers} />
        </StorageProviders>,
    )

    expect(screen.getByText('1개')).toBeDefined()
    expect(listActions()).toEqual(['선택 해제', '다운로드', '이름 변경', '이동', '삭제'])
    screen.getAllByRole('button').forEach((button) => fireEvent.click(button))
    expect(Object.values(handlers).map((handler) => handler.mock.calls.length)).toEqual([1, 1, 1, 1, 1])
})

test('할 수 없는 동작은 빠진다', () => {
    render(
        <StorageProviders initialLocale='ko'>
            <SelectionBar count={3} onClear={mock()} onMove={mock()} onDelete={mock()} />
        </StorageProviders>,
    )

    expect(listActions()).toEqual(['선택 해제', '이동', '삭제'])
})
