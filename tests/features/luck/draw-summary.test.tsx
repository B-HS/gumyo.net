import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { DrawSummary } from '@features/luck/draw-summary/draw-summary'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

const readFacts = (container: HTMLElement) =>
    [...container.querySelectorAll('dl > div')].map((tile) => [tile.querySelector('dt')?.textContent, tile.querySelector('dd')?.textContent])

test('1인당 당첨금은 소수 하나, 판매금액은 정수 억원으로 적는다', () => {
    const { container } = render(<DrawSummary result={createLottoResult()} />)

    expect(readFacts(container)).toEqual([
        ['1등 1인당', '11억원'],
        ['1등 당첨자', '24명'],
        ['총 판매금액', '1,231억원'],
    ])
})

test('1등이 없으면 0으로 적고 흐리게 한다', () => {
    const { container } = render(<DrawSummary result={createLottoResult({ rank1Prize: 0, rank1Winners: 0 })} />)

    expect(readFacts(container).slice(0, 2)).toEqual([
        ['1등 1인당', '0원'],
        ['1등 당첨자', '0명'],
    ])
    expect([...container.querySelectorAll('dd')].map(({ className }) => className.includes('text-muted-foreground'))).toEqual([true, true, false])
})
