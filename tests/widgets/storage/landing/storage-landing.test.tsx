import { expect, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { StorageLanding } from '@widgets/storage/landing/storage-landing'

const LocaleButton: FC = () => {
    const setLocale = useSetLocale()

    return <button onClick={() => setLocale('en')}>en</button>
}

const renderLanding = () =>
    render(
        <StorageProviders initialLocale='ko'>
            <LocaleButton />
            <StorageLanding />
        </StorageProviders>,
    )

test('첫 구역의 버튼은 보관함과 로그인으로, 마지막 버튼은 로그인으로 간다', () => {
    renderLanding()

    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['시작하기', '/storage'],
        ['회원가입', '/login'],
        ['무료로 시작하기', '/login'],
    ])
})

test('기능 여섯 가지가 정해진 순서로 나오고 바닥글은 본문 밖에 있다', () => {
    renderLanding()

    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
        '넉넉한 스토리지',
        '비공개 보관',
        '빠른 업로드',
        '폴더 관리',
        '정렬과 종류별 보기',
        '모바일 지원',
    ])
    expect(within(screen.getByRole('main')).queryByRole('contentinfo')).toBeNull()
    expect(screen.getByRole('contentinfo').textContent).toContain('Storage')
})

test('언어를 바꾸면 새로고침 없이 소개 문구가 바뀐다', () => {
    renderLanding()
    fireEvent.click(screen.getByRole('button', { name: 'en' }))

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('All your files in one place')
    expect(screen.getByRole('main').textContent).not.toMatch(/[가-힣]/)
})
