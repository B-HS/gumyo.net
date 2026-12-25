import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { MessageRecord } from '@entities/blog-message/blog-message.schema'
import { TIMESTAMP } from '@tests/support/fake-hub'
import { HomeLogSection } from '@widgets/blog/home/home-log-section'

const IMAGE = { id: 'image-1', url: 'https://image.test/a.webp', mimeType: 'image/webp', width: 640, height: 480 }

const createMessage = (id: string, images: MessageRecord['images']): MessageRecord => ({
    id,
    userId: 'user-1',
    body: `본문 ${id}`,
    replyToId: null,
    retweetOfId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
    images,
    user: { id: 'user-1', name: '김하늘', image: null },
})

test('로그 줄은 저마다 그 로그의 자리로 가고 그림이 있으면 수를 보인다', () => {
    render(<HomeLogSection messages={[createMessage('a', [IMAGE]), createMessage('b', [])]} total={2} />)

    const rows = within(screen.getByRole('list', { name: '최근 로그' })).getAllByRole('listitem')

    expect(rows.map((row) => within(row).getByRole('link').getAttribute('href'))).toEqual(['/log#log-a', '/log#log-b'])
    expect(rows.map((row) => row.textContent.includes('이미지 1'))).toEqual([true, false])
    expect(screen.getByRole('link', { name: '로그 전체' }).getAttribute('href')).toBe('/log')
})
