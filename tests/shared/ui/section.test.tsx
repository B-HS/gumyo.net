import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { Section } from '@shared/ui/section'

describe('Section', () => {
    test('구역의 이름은 제목이고 설명과 개수가 섞이지 않는다', () => {
        render(
            <Section id='recent' title='최근 회차' count={5} description='지난 5주'>
                본문
            </Section>,
        )

        expect(screen.getByRole('region', { name: '최근 회차' }).id).toBe('recent')
    })

    test('lang 은 본문에만 걸고 머리와 맺음 줄은 화면의 언어로 남긴다', () => {
        render(
            <Section title='일본어 기사' lang='ja' foot={<p>모두 보기</p>}>
                <p>記事</p>
            </Section>,
        )

        expect(screen.getByText('記事').closest('[lang]')?.getAttribute('lang')).toBe('ja')
        expect(screen.getByRole('heading').closest('[lang]')).toBeNull()
        expect(screen.getByText('모두 보기').closest('[lang]')).toBeNull()
    })
})
