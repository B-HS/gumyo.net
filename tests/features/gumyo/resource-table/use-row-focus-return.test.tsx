import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { RowRemoveButton } from '@features/gumyo/resource-table/row-remove-button'
import { useRowFocusReturn } from '@features/gumyo/resource-table/use-row-focus-return'

const SPECIAL_ID = 'user:a.b'

const Rows: FC<{ rowId?: string | number }> = ({ rowId }) => {
    const { contentRef, returnFocusToRow } = useRowFocusReturn()

    return (
        <div ref={contentRef} onClick={({ nativeEvent }) => returnFocusToRow(nativeEvent, rowId)}>
            <div data-slot='resource-table' tabIndex={-1}>
                <RowRemoveButton label='숫자' rowId={7} onClick={() => undefined} />
                <RowRemoveButton label='글자' rowId={SPECIAL_ID} onClick={() => undefined} />
                <span data-row-action='wrapped'>
                    <button type='button'>감싼 단추</button>
                </span>
            </div>
            <p>닫기</p>
        </div>
    )
}

test.each([
    [7, '숫자'],
    [SPECIAL_ID, '글자'],
    ['wrapped', '감싼 단추'],
])('%s 의 창이 닫히면 그 줄의 단추로 돌아간다', (rowId, name) => {
    render(<Rows rowId={rowId} />)

    fireEvent.click(screen.getByText('닫기'))
    expect(document.activeElement).toBe(screen.getByRole('button', { name }))
})

test.each([[8], [undefined]])('줄이 없으면(%s) 표로 간다', (rowId) => {
    const { container } = render(<Rows rowId={rowId} />)

    fireEvent.click(screen.getByText('닫기'))
    expect(document.activeElement).toBe(container.querySelector('[data-slot=resource-table]'))
})
