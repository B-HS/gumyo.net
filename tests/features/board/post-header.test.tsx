import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PostHeader } from '@features/board/post-header'

describe('PostHeader', () => {
    test('제목은 기본이 h1 이고 위에 화면 제목이 있으면 h2 로 바꾼다', () => {
        const { rerender } = render(<PostHeader title='짐은 어디에 맡기나요' titleId='post-title' />)
        expect(screen.getByRole('heading', { level: 1, name: '짐은 어디에 맡기나요' }).id).toBe('post-title')

        rerender(<PostHeader title='짐은 어디에 맡기나요' titleTag='h2' />)
        expect(screen.getByRole('heading', { level: 2 })).toBeDefined()
    })

    test('배지, 작성자, 정보가 없으면 제목만 그린다', () => {
        const { container } = render(<PostHeader title='짐은 어디에 맡기나요' />)

        expect(container.querySelector('header')?.childElementCount).toBe(1)
    })

    test('정보 줄은 작성자가 없어도 그린다', () => {
        render(<PostHeader title='짐은 어디에 맡기나요' facts={<span>조회 12</span>} />)

        expect(screen.getByText('조회 12').parentElement?.dataset.slot).toBe('post-facts')
    })

    test('제목과 정보 줄에 클래스를 따로 넘긴다', () => {
        render(<PostHeader title='제목' author='김하늘' facts={<span>조회 12</span>} titleClassName='opacity-40' factsClassName='xl:hidden' />)

        expect(screen.getByRole('heading').classList.contains('opacity-40')).toBe(true)
        expect(screen.getByText('김하늘').classList.contains('xl:hidden')).toBe(true)
    })
})
