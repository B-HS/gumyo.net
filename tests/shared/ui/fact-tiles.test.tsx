import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { FactTiles } from '@shared/ui/fact-tiles'

const LocalizedLink: FC<ComponentProps<'a'>> = ({ href, ...props }) => <a {...props} href={`/ja${href}`} />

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
                linkComponent={LocalizedLink}
                items={[
                    { id: 'a', label: '예시 연구소', value: '128', href: '/article?vendor=a' },
                    { id: 'b', label: '보기 회사', value: '7' },
                ]}
            />,
        )

        expect(getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['예시 연구소', '/ja/article?vendor=a']])
    })
})
