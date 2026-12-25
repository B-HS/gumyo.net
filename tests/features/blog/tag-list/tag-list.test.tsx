import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { TagList } from '@features/blog/tag-list/tag-list'

const TAGS = [{ tagId: 3, tag: 'bun', postCount: 4 }]

test('배지는 태그로 거른 목록으로 가고 글 수를 붙인다', () => {
    render(<TagList tags={TAGS} />)

    expect(screen.getByRole('list', { name: '태그' })).toBeDefined()
    expect(screen.getByRole('link', { name: '#bun 4' }).getAttribute('href')).toBe('/article?tagIds=3')
})

test('글자 모양은 글 수 없이 링크만 그린다', () => {
    render(<TagList tags={TAGS} variant='text' />)

    expect(screen.getByRole('link', { name: '#bun' }).getAttribute('href')).toBe('/article?tagIds=3')
})

test('미리보기에서는 두 모양 모두 링크가 아니다', () => {
    render(
        <>
            <TagList tags={TAGS} isPreview />
            <TagList tags={TAGS} variant='text' isPreview />
        </>,
    )

    expect(screen.getAllByText('#bun')).toHaveLength(2)
    expect(screen.queryByRole('link')).toBeNull()
})
