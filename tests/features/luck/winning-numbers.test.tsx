import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { WinningNumbers } from '@features/luck/winning-numbers/winning-numbers'

test('여섯 번호와 보너스를 순서대로 버튼으로 그리고 고른 번호만 눌린 상태다', () => {
    const handleSelect = mock<(number: number) => void>(() => {})
    render(<WinningNumbers numbers={[1, 7, 9, 17, 27, 38]} bonusNumber={31} focusedNumber={9} onSelect={handleSelect} />)
    const buttons = within(screen.getByRole('list', { name: '당첨번호' })).getAllByRole('button')

    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['1번', '7번', '9번', '17번', '27번', '38번', '보너스 31번'])
    expect(buttons.map(({ textContent }) => textContent)).toEqual(['1', '7', '9', '17', '27', '38', '31보너스'])
    expect(buttons.map((button) => button.getAttribute('aria-pressed') === 'true')).toEqual([false, false, true, false, false, false, false])

    buttons.forEach((button) => fireEvent.click(button))
    expect(handleSelect.mock.calls).toEqual([[1], [7], [9], [17], [27], [38], [31]])
})
