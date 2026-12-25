import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { PrizeTable } from '@features/luck/prize-table/prize-table'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

const readRows = () =>
    screen
        .getAllByRole('row')
        .slice(1)
        .map((row) =>
            within(row)
                .getAllByRole('cell')
                .map(({ textContent }) => textContent),
        )

describe('PrizeTable', () => {
    test('등위마다 조건과 당첨자, 1인당 당첨금, 총액을 적는다', () => {
        render(<PrizeTable result={createLottoResult()} />)

        expect(screen.getByRole('region', { name: '등위별 당첨금' })).toBeTruthy()
        expect(screen.getAllByRole('columnheader').map(({ textContent }) => textContent)).toEqual(['등위', '조건', '당첨자', '1인당', '총액'])
        expect(readRows()).toEqual([
            ['1등', '6개 번호 일치', '24명', '1,102,298,407원', '26,455,161,768원'],
            ['2등', '5개 번호 + 보너스 일치', '153명', '28,818,259원', '4,409,193,627원'],
            ['3등', '5개 번호 일치', '4,649명', '948,418원', '4,409,195,282원'],
            ['4등', '4개 번호 일치', '211,663명', '50,000원', '10,583,150,000원'],
            ['5등', '3개 번호 일치', '3,139,766명', '5,000원', '15,698,830,000원'],
        ])
        expect(screen.getByText('총 당첨자 3,356,255명')).toBeTruthy()
    })

    test('총 당첨자를 모르면 적지 않고, 1등이 없으면 0으로 적는다', () => {
        render(<PrizeTable result={createLottoResult({ totalWinners: null, rank1Winners: 0, rank1Prize: 0, rank1TotalPrize: 0 })} />)

        expect(screen.queryByText(/총 당첨자/)).toBeNull()
        expect(readRows()[0]).toEqual(['1등', '6개 번호 일치', '0명', '0원', '0원'])
    })
})
