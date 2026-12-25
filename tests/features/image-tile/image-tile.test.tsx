import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { ImageTile } from '@features/image-tile/image-tile'

const PROPS = { label: '겨울 바다 이미지 메뉴', fallbackLabel: '불러오지 못함', source: { src: 'https://example.com/winter.png' } }

const getTile = () => screen.getByRole('button', { name: PROPS.label })

test('이름은 버튼이 갖고 그림은 비운다. 크기별 주소를 그대로 넘긴다', () => {
    render(<ImageTile {...PROPS} source={{ ...PROPS.source, srcSet: 'https://example.com/winter.png 96w', sizes: '96px' }} />)
    const image = getTile().querySelector('img')

    expect([image?.getAttribute('alt'), image?.getAttribute('srcset'), image?.getAttribute('sizes')]).toEqual([
        '',
        'https://example.com/winter.png 96w',
        '96px',
    ])
})

test('불러오지 못하면 문구가 보이고 버튼 이름은 그대로다', () => {
    render(<ImageTile {...PROPS} />)
    fireEvent.error(getTile().querySelector('img') ?? getTile())

    expect(getTile().textContent).toBe(PROPS.fallbackLabel)
})

test('메뉴의 여는 버튼으로 쓸 수 있다', () => {
    const onSelect = mock()
    render(
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <ImageTile {...PROPS} />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuItem onSelect={onSelect}>본문에 넣기</DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>,
    )
    const tile = getTile()
    fireEvent.keyDown(tile, { key: 'Enter' })

    expect(tile.dataset.state).toBe('open')
    fireEvent.click(screen.getByRole('menuitem', { name: '본문에 넣기' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
})
