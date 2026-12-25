import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { CommentSignInPrompt } from '@features/comment/comment-sign-in-prompt'

test('설명이 없으면 제목과 버튼만 그린다', () => {
    const { rerender, container } = render(<CommentSignInPrompt title='댓글을 쓰려면 로그인하세요' action={<a href='/login'>로그인</a>} />)
    expect(container.querySelectorAll('p')).toHaveLength(1)
    expect(screen.getByRole('link', { name: '로그인' }).getAttribute('href')).toBe('/login')

    rerender(<CommentSignInPrompt title='댓글을 쓰려면 로그인하세요' description='보던 글로 돌아옵니다.' action={null} />)
    expect(container.querySelectorAll('p')).toHaveLength(2)
})
