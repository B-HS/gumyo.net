import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { ArticleListItem } from '@entities/trender/article/article.schema'
import { ArticleRow } from '@features/trender/article-row/article-row'

const ARTICLE: ArticleListItem = { id: 3, title: '새 모델', sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: '2026-11-02T00:30:00.000Z' }

const renderRow = (article: Partial<ArticleListItem> = {}, props: Partial<ComponentProps<typeof ArticleRow>> = {}) =>
    render(
        <ul>
            <ArticleRow article={{ ...ARTICLE, ...article }} isRead={false} action={<button type='button'>북마크</button>} {...props} />
        </ul>,
    )

describe('기사 행', () => {
    test('제목은 기사로 가는 링크이고 한국 시각과 출처의 주제를 보인다', () => {
        const { container } = renderRow()

        expect(screen.getByRole('link', { name: '새 모델' }).getAttribute('href')).toBe('/article/3')
        expect(container.querySelector('time')?.textContent).toBe('2026.11.02 09:30')
        expect(screen.queryByText('Qiita AI')).not.toBeNull()
        expect(screen.queryByText('읽음')).toBeNull()
    })

    test('발행 시각이 없으면 time 을 남기지 않는다', () => {
        expect(renderRow({ publishedAt: null }).container.querySelector('time')).toBeNull()
    })

    test('매체 이름이 기업 이름과 다르면 둘 다 보이고 매체 이름만 줄어든다', () => {
        renderRow({ vendor: 'google', sourceValue: 'https://deepmind.google/blog/rss.xml' })

        expect(screen.getByText('Google').className).toContain('shrink-0')
        expect(screen.getByText('DeepMind').className).toContain('truncate')
    })

    test('매체 이름이 기업 이름과 같으면 한 번만 보인다', () => {
        renderRow({ vendor: 'openai', sourceValue: 'https://openai.com/news/rss.xml' })
        expect(screen.getAllByText('OpenAI')).toHaveLength(1)
    })

    test('읽은 기사는 흐린 제목과 읽음 글자를 함께 보인다', () => {
        renderRow({}, { isRead: true })

        expect(screen.getByRole('link').className).toContain('text-muted-foreground')
        expect(screen.getAllByText('읽음')).toHaveLength(2)
    })

    test('버튼을 눌러도 기사를 연 것으로 보지 않는다', () => {
        const onOpen = mock()
        renderRow({}, { onOpen })
        fireEvent.click(screen.getByRole('button'))
        expect(onOpen).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('link'))
        expect(onOpen).toHaveBeenCalledTimes(1)
    })
})
