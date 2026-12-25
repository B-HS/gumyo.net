import { beforeEach, expect, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { FC } from 'react'
import type { Draw } from '@entities/luck/draw'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { useNumberSelection } from '@features/luck/number-selection/use-number-selection'
import { NumberSlip } from '@features/luck/number-slip/number-slip'
import { removeStoredValue } from '@shared/hooks/use-stored-value'

const KEY = 'luck:my-numbers'

const DRAWS: readonly Draw[] = [
    { episode: 1204, numbers: [6, 7, 13, 33, 35, 37], bonusNumber: 27, firstPrizeWinners: 8 },
    { episode: 1203, numbers: [1, 5, 12, 18, 26, 31], bonusNumber: 45, firstPrizeWinners: 9 },
    { episode: 1202, numbers: [13, 20, 21, 26, 29, 38], bonusNumber: 10, firstPrizeWinners: 6 },
]

const Slip: FC = () => {
    const { mode, focusedNumber, myNumbers, setMode, toggleNumber, clear } = useNumberSelection()
    return (
        <NumberSlip
            draw={{ episode: 1204, numbers: [6, 7, 13, 33, 35, 37], bonusNumber: 27, firstPrizeWinners: 8 }}
            draws={DRAWS}
            mode={mode}
            focusedNumber={focusedNumber}
            myNumbers={myNumbers}
            onModeChange={setMode}
            onToggle={toggleNumber}
            onClear={clear}
        />
    )
}

const renderSlip = () => render(<Slip />, { wrapper: NumberSelectionProvider })

const getCell = (name: string) => within(screen.getByRole('list', { name: '번호판 1부터 45' })).getByRole('button', { name })

const chooseMine = () => fireEvent.click(screen.getByRole('radio', { name: '내 번호' }))

const readNote = () => document.querySelector('[aria-live=polite]')?.textContent

beforeEach(() => removeStoredValue(KEY))

test('당첨번호와 보너스를 이름으로 알리고, 고르지 않으면 안내만 있다', () => {
    renderSlip()

    expect(document.querySelector('#frequency')?.getAttribute('aria-label')).toBe('번호판')
    expect(within(screen.getByRole('list', { name: '번호판 1부터 45' })).getAllByRole('button')).toHaveLength(45)
    expect(getCell('6번, 당첨번호')).toBeTruthy()
    expect(getCell('27번, 보너스 번호')).toBeTruthy()
    expect(getCell('14번')).toBeTruthy()
    expect(readNote()).toBe('번호를 누르면 언제 나왔는지 표에서 이어집니다')
    expect(screen.queryByRole('button', { name: '해제' })).toBeNull()
})

test('번호를 고르면 횟수와 마지막 회차, 함께 나온 번호를 적고 해제할 수 있다', () => {
    renderSlip()
    fireEvent.click(getCell('13번, 당첨번호'))

    expect(getCell('13번, 당첨번호').getAttribute('aria-pressed')).toBe('true')
    expect(readNote()).toBe('13번 최근 3회 중 2번, 마지막은 제 1204회함께 많이 나온 번호 6, 7, 20')

    fireEvent.click(screen.getByRole('button', { name: '해제' }))
    expect(getCell('13번, 당첨번호').getAttribute('aria-pressed')).toBe('false')
})

test('보너스로만 나온 번호는 나오지 않은 것으로 센다', () => {
    renderSlip()
    fireEvent.click(getCell('27번, 보너스 번호'))

    expect(readNote()).toBe('27번 최근 3회 중 0번최근 3회에는 나오지 않았습니다')
})

test('내 번호는 여섯 개까지 칠하고 5등 이상인 횟수를 적는다', () => {
    renderSlip()
    chooseMine()
    expect(readNote()).toBe('번호를 6개 더 칠하세요')
    expect(screen.getByRole('button', { name: '지우기' }).getAttribute('aria-disabled')).toBe('true')

    ;[6, 7, 13, 1, 2].forEach((number) => fireEvent.click(getCell(`${number}번`)))
    expect(readNote()).toBe('번호를 1개 더 칠하세요')

    fireEvent.click(getCell('3번'))
    expect(readNote()).toBe('최근 3회 가운데 5등 이상 1번')
    expect(getCell('4번').getAttribute('aria-disabled')).toBe('true')
    expect(getCell('3번').getAttribute('aria-disabled')).toBeNull()

    fireEvent.click(getCell('4번'))
    expect(getCell('4번').getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(screen.getByRole('button', { name: '지우기' }))
    expect(readNote()).toBe('번호를 6개 더 칠하세요')
})

test('화살표로 옮기면 Space 를 누르지 않아도 표시할 것이 바뀐다', async () => {
    renderSlip()
    const winning = screen.getByRole('radio', { name: '당첨번호' })
    winning.focus()
    fireEvent.keyDown(winning, { key: 'ArrowRight' })

    const mine = screen.getByRole('radio', { name: '내 번호' })
    await waitFor(() => expect(mine.getAttribute('aria-checked')).toBe('true'))
    expect(document.activeElement).toBe(mine)

    fireEvent.click(mine)
    expect(mine.getAttribute('aria-checked')).toBe('true')
})
