import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { ArticleDocument } from '@features/trender/article-document/article-document'

test('제목은 하나의 h1 이고 키워드는 본문 뒤에 # 을 붙여 한 번씩 나온다', () => {
    const { container } = render(
        <ArticleDocument title='새 모델' keywords={['LLM', '추론', 'LLM']}>
            <p>본문</p>
        </ArticleDocument>,
    )

    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['새 모델'])
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['#LLM', '#추론'])
    expect(container.textContent).toBe('새 모델본문#LLM#추론')
})

test('키워드가 없으면 빈 목록을 남기지 않는다', () => {
    render(<ArticleDocument title='새 모델' />)
    expect(screen.queryByRole('list')).toBeNull()
})
