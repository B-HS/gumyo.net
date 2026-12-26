import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { FactTiles } from '@shared/ui/fact-tiles'

describe('FactTiles', () => {
    test('이름과 값을 dt 와 dd 의 짝으로 적고 0 을 흐리게 할 수 있다', () => {
        const { container } = render(
            <FactTiles
                size='key'
                items={[
                    { id: 'received', label: '받은 수', value: '1,284' },
                    { id: 'changed', label: '변경 수', value: '0', isMuted: true },
                ]}
            />,
        )
        const pairs = [...container.querySelectorAll('dl > div')].map((tile) => [
            tile.querySelector('dt')?.textContent,
            tile.querySelector('dd')?.textContent,
            tile.querySelector('dd')?.classList.contains('text-muted-foreground'),
        ])

        expect(pairs).toEqual([
            ['받은 수', '1,284', false],
            ['변경 수', '0', true],
        ])
    })

    test('주소가 있는 칸만 이름을 읽는 링크가 된다', () => {
        const { getAllByRole } = render(
            <FactTiles
                items={[
                    { id: 'a', label: '예시 연구소', value: '128', href: '/article?vendor=a' },
                    { id: 'b', label: '보기 회사', value: '7' },
                ]}
            />,
        )

        expect(getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['예시 연구소', '/article?vendor=a']])
    })

    test('목록에 이름을 달고 설명이 있는 칸에만 값 다음에 설명을 적는다', () => {
        const { container, getByLabelText } = render(
            <FactTiles
                label='통계'
                size='value'
                items={[
                    { id: 'cleared', label: '클리어', value: '12', hint: '클리어율 40%' },
                    { id: 'plays', label: '플레이', value: '30' },
                ]}
            />,
        )
        const tiles = [...container.querySelectorAll('dl > div')]

        expect(getByLabelText('통계').tagName).toBe('DL')
        expect(tiles.map((tile) => [...tile.querySelectorAll('dd')].map(({ textContent }) => textContent))).toEqual([['12', '클리어율 40%'], ['30']])
        expect(tiles.every(({ classList }) => classList.contains('justify-start') && !classList.contains('justify-between'))).toBe(true)
    })
})
