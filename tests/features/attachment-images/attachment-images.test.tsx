import { expect, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AttachmentImages } from '@features/attachment-images/attachment-images'

const PROPS = {
    label: '승차권 첨부 이미지',
    openLabel: '{name} 크게 보기',
    fallbackLabel: '불러오지 못했습니다',
    images: [
        { id: 'seat', name: '좌석 안내', url: 'https://example.com/seat.png' },
        { id: 'map', name: '약도', url: 'https://example.com/map.png', thumbnail: { src: 'https://example.com/map-small.png' } },
    ],
}

const getList = () => screen.getByRole('list', { name: PROPS.label, hidden: true })

test('작은 그림이 있으면 그것을 보이고 없으면 원본을 보인다', () => {
    render(<AttachmentImages {...PROPS} />)

    expect([...getList().querySelectorAll('img')].map((image) => image.getAttribute('src'))).toEqual([
        'https://example.com/seat.png',
        'https://example.com/map-small.png',
    ])
    expect(within(getList()).queryAllByRole('link')).toHaveLength(0)
})

test('불러오기 전에도 그림을 가리지 않는다', () => {
    render(<AttachmentImages {...PROPS} />)

    const images = [...getList().querySelectorAll('img')]
    expect(
        images.map(({ classList }) => [classList.contains('opacity-100'), classList.contains('opacity-0'), classList.contains('absolute')]),
    ).toEqual([
        [true, false, true],
        [true, false, true],
    ])
})

test('누른 그림을 원본으로 크게 보이고 닫으면 그 그림으로 초점이 돌아온다', async () => {
    render(<AttachmentImages {...PROPS} />)
    const opener = screen.getByRole('button', { name: '약도 크게 보기' })
    opener.focus()
    fireEvent.click(opener)

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('2 / 2').tagName).toBe('SPAN')
    expect(within(dialog).queryAllByText('약도')).toHaveLength(0)
    expect(within(dialog).getByRole('img', { name: '약도' }).getAttribute('src')).toBe('https://example.com/map.png')

    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(document.activeElement === opener).toBe(true))
})

test('hasNames 면 이름이 원본을 새 탭으로 열고 인쇄할 글자에 주소가 있다', () => {
    render(<AttachmentImages {...PROPS} hasNames newTabHint='새 탭에서 열림' />)
    const link = screen.getByRole('link', { name: '좌석 안내 새 탭에서 열림' })

    expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel'), link.title]).toEqual([
        'https://example.com/seat.png',
        '_blank',
        'noopener noreferrer',
        '좌석 안내',
    ])
    expect(screen.getByText('좌석 안내: https://example.com/seat.png').className).toContain('print:block')
})

test('hasNames 면 크게 보기의 머리에 개수와 이름이 함께 나온다', () => {
    render(<AttachmentImages {...PROPS} hasNames />)
    fireEvent.click(screen.getByRole('button', { name: '약도 크게 보기' }))

    const dialog = screen.getByRole('dialog')
    expect([within(dialog).getByText('2 / 2').tagName, within(dialog).getByText('약도').tagName]).toEqual(['SPAN', 'SPAN'])
})

test('불러오지 못한 그림 자리에 문구가 보인다', () => {
    render(<AttachmentImages {...PROPS} />)
    const button = screen.getByRole('button', { name: '좌석 안내 크게 보기' })
    fireEvent.error(button.querySelector('img') ?? button)

    expect(button.textContent).toBe(PROPS.fallbackLabel)
})
