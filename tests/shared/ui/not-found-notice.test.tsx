import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

test('404 표식과 제목, 버튼을 한 구역에 그린다', () => {
    render(
        <NotFoundNotice title='페이지를 찾을 수 없습니다' description='주소를 확인해 주세요.'>
            <a href='/'>홈으로</a>
        </NotFoundNotice>,
    )
    const notice = screen.getByRole('region', { name: '페이지를 찾을 수 없습니다' })

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('페이지를 찾을 수 없습니다')
    expect(notice.textContent).toBe('ERROR 404페이지를 찾을 수 없습니다주소를 확인해 주세요.홈으로')
})
