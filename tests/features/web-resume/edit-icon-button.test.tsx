import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { EditIconButton } from '@features/web-resume/edit-icon-button'

test('이름이 있고 폼을 제출하지 않으며 인쇄에 나오지 않는다', () => {
    const onClick = mock()
    render(<EditIconButton action='remove' label='회사 삭제' onClick={onClick} />)
    const button = screen.getByRole<HTMLButtonElement>('button', { name: '회사 삭제' })
    fireEvent.click(button)

    expect(onClick).toHaveBeenCalledTimes(1)
    expect([button.type, button.title, button.classList.contains('print:hidden')]).toEqual(['button', '회사 삭제', true])
})
