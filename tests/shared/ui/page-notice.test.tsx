import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { PageNotice } from '@shared/ui/page-notice'

const TITLE = '페이지를 찾을 수 없습니다'

describe('PageNotice', () => {
    test('제목으로 이름 붙은 구역이고 role 을 넘길 때만 알림으로 읽힌다', () => {
        const { getByRole, queryByRole, rerender } = render(<PageNotice title={TITLE} />)

        expect(getByRole('region', { name: TITLE }).tagName).toBe('SECTION')
        expect(getByRole('heading', { level: 1 }).textContent).toBe(TITLE)
        expect(queryByRole('alert')).toBeNull()

        rerender(<PageNotice title={TITLE} role='alert' headingTag='h2' />)
        expect(getByRole('alert', { name: TITLE }).contains(getByRole('heading', { level: 2 }))).toBe(true)
    })

    test('그림은 읽지 않고 표식과 설명, 버튼은 읽는다', () => {
        const { container, getByText, getByRole } = render(
            <PageNotice title={TITLE} eyebrow='ERROR 404' description='주소를 확인해 주세요.' media={<svg />}>
                <a href='/'>홈으로</a>
            </PageNotice>,
        )

        expect(container.querySelector('svg')?.closest('[aria-hidden=true]')).not.toBeNull()
        expect([getByText('ERROR 404'), getByText('주소를 확인해 주세요.')].map(({ tagName }) => tagName)).toEqual(['P', 'P'])
        expect(getByRole('link', { name: '홈으로' }).getAttribute('href')).toBe('/')
    })
})
