import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { Draw } from '@entities/luck/draw'
import { RecentDrawTable } from '@features/luck/recent-draw-table/recent-draw-table'

const DRAWS: Draw[] = [
    { episode: 1204, numbers: [6, 7, 13, 33, 35, 37], bonusNumber: 27, firstPrizeWinners: 8 },
    { episode: 1203, numbers: [1, 5, 13, 18, 26, 31], bonusNumber: 45, firstPrizeWinners: 1009 },
]
const FIRST_NUMBER_CELL = 0
const LAST_CELL = 45

const renderTable = (props: Partial<ComponentProps<typeof RecentDrawTable>> = {}) => {
    const onSelect = mock<(number: number) => void>(() => undefined)
    render(<RecentDrawTable draws={DRAWS} mode='winning' focusedNumber={null} myNumbers={[]} onSelect={onSelect} {...props} />)
    return onSelect
}

const readCells = (episode: number) =>
    within(screen.getByRole('row', { name: new RegExp(`^제 ${episode}회`) }))
        .getAllByRole('cell')
        .map(({ textContent }) => textContent)

const readNamedNumbers = (episode: number) =>
    readCells(episode)
        .slice(FIRST_NUMBER_CELL, LAST_CELL)
        .flatMap((name, index) => (name ? [[index + 1, name]] : []))

describe('RecentDrawTable', () => {
    test('실제 회차 수를 제목에 적고 회차마다 당첨과 보너스, 1등 당첨자를 적는다', () => {
        renderTable()

        expect(screen.getByRole('region', { name: '최근 2회' }).id).toBe('recent')
        expect(screen.getByText('빗금은 보너스 번호')).toBeTruthy()
        expect(readNamedNumbers(1204)).toEqual([
            [6, '당첨'],
            [7, '당첨'],
            [13, '당첨'],
            [27, '보너스'],
            [33, '당첨'],
            [35, '당첨'],
            [37, '당첨'],
        ])
        expect(screen.getByRole('columnheader', { name: '1등' })).toBeTruthy()
        expect([1204, 1203].map((episode) => readCells(episode)[LAST_CELL])).toEqual(['8명', '1,009명'])
    })

    test('회차마다 링크가 있고 보고 있는 회차의 행을 알린다', () => {
        renderTable()

        expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/episode/1204', '/episode/1203'])
        expect(screen.getAllByRole('row').map((row) => row.getAttribute('aria-current'))).toEqual([null, 'true', null])
    })

    test('머리의 번호를 누르면 그 번호를 넘기고 Tab 으로는 가지 않는다', () => {
        const onSelect = renderTable()
        const button = screen.getByRole('button', { name: '13번 보기' })

        fireEvent.click(button)
        expect(onSelect.mock.calls).toEqual([[13]])
        expect(button.tabIndex).toBe(-1)
        expect(screen.getByRole('region', { name: '회차별 당첨번호 표' }).tabIndex).toBe(0)
    })

    test('내 번호가 여섯 개면 등수와 겹친 번호를 적는다', () => {
        renderTable({ mode: 'mine', myNumbers: [6, 7, 13, 33, 35, 27] })

        expect(screen.getByText('테두리가 내 번호, 오른쪽이 등수')).toBeTruthy()
        expect(screen.getByRole('columnheader', { name: '결과' })).toBeTruthy()
        expect(readCells(1204)[LAST_CELL]).toBe('2등')
        expect(readCells(1203)[LAST_CELL]).toBe('–낙첨')
        expect(readNamedNumbers(1204)).toContainEqual([27, '보너스, 내 번호'])
        expect(readNamedNumbers(1203)).toContainEqual([13, '당첨, 내 번호'])
    })

    test('내 번호를 다 채우기 전에는 결과를 비운다', () => {
        renderTable({ mode: 'mine', myNumbers: [6, 7, 13, 33, 35] })

        expect([1204, 1203].map((episode) => readCells(episode)[LAST_CELL])).toEqual(['', ''])
    })
})
