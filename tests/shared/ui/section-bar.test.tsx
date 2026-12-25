import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'

describe('SectionBar', () => {
    test('제목 요소에는 제목만 들어가고 개수와 설명은 밖에 있다', () => {
        render(<SectionBar title='최근 공개 트립' count={1234} countUnit='개' description='다른 사람이 공개한 일정입니다.' />)

        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('최근 공개 트립')
        expect(screen.getByText('1,234')).toBeDefined()
        expect(screen.getByText('다른 사람이 공개한 일정입니다.')).toBeDefined()
    })

    test('개수가 0 이어도 보이고 없으면 그리지 않는다', () => {
        const { rerender } = render(<SectionBar title='댓글' count={0} />)
        expect(screen.getByText('0')).toBeDefined()

        rerender(<SectionBar title='댓글' />)
        expect(screen.queryByText('0')).toBeNull()
    })

    test('설명은 좁은 화면에서 숨고 상태를 알리는 설명은 남긴다', () => {
        const { rerender } = render(<SectionBar title='기업별 소식' description='최근 7일' />)
        expect(screen.getByText('최근 7일').classList.contains('max-sm:hidden')).toBe(true)

        rerender(<SectionBar title='기업별 소식' description='최근 7일' isDescriptionKept />)
        expect(screen.getByText('최근 7일').classList.contains('max-sm:hidden')).toBe(false)
    })
})

describe('SectionMoreLink', () => {
    test('목적을 알려 주는 이름을 따로 줄 수 있다', () => {
        const { rerender } = render(<SectionMoreLink href='/explore' label='전체' variant='cell' linkComponent='a' />)
        expect(screen.getByRole('link', { name: '전체' }).getAttribute('href')).toBe('/explore')

        rerender(<SectionMoreLink href='/explore' label='전체' ariaLabel='공개 트립 전체' variant='cell' linkComponent='a' />)
        expect(screen.getByRole('link', { name: '공개 트립 전체' })).toBeDefined()
    })
})
