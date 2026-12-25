import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { EditableItemList } from '@features/web-resume/editable-item-list'
import { editText } from '@tests/support/edit-text'

const ITEMS = ['React', 'Hono']
const LABELS = { item: '{group} {index}', add: '{group} 추가', remove: '{group} {index} 삭제' }

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

test.each(['badge', 'text'] as const)('%s 모양은 목록이고 보는 동안에는 편집 요소가 없다', (variant) => {
    render(<EditableItemList items={ITEMS} variant={variant} labels={LABELS} />)

    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(ITEMS)
    expect(screen.queryAllByRole('button').length + screen.queryAllByRole('textbox').length).toBe(0)
})

test('고치고 더하고 빼면 그 자리만 바뀐 새 목록을 넘긴다', () => {
    const onItemsChange = mock()
    render(<EditableItemList items={ITEMS} variant='badge' labels={LABELS} labelValues={{ group: '스킬' }} edit={{ onItemsChange }} />)

    editText('스킬 2', 'Drizzle')
    press('스킬 1 삭제')
    press('스킬 추가')

    expect(onItemsChange.mock.calls).toEqual([[['React', 'Drizzle']], [['Hono']], [['React', 'Hono', '']]])
})

test('배지는 좁은 화면에서만 줄을 바꾸고 인쇄 배치는 그대로다', () => {
    render(<EditableItemList items={ITEMS} variant='badge' labels={LABELS} />)
    const classNames = [...screen.getByRole('list').classList]

    expect(classNames.filter((name) => name.includes('flex-wrap'))).toEqual(['not-print:max-md:flex-wrap'])
})
