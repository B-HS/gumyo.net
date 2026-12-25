import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { LoginLayout, type LoginLayoutProps } from '@features/auth/login-layout'

const ACCOUNT_PROPS = {
    variant: 'social',
    eyebrow: 'AUTH',
    accountLabel: 'GitHub 계정',
    title: '로그인',
    description: '댓글을 쓰려면 로그인하세요.',
} as const
const PROPS: LoginLayoutProps = {
    ...ACCOUNT_PROPS,
    featureTitle: '주요 기능',
    features: [
        { title: '날짜별 일정', description: '하루치 일정을 시간순으로 쌓습니다.' },
        { title: '공개 링크', description: '읽기 전용 주소로 일정을 공유합니다.' },
    ],
}

test('로그인 칸은 h1 제목으로, 소개 칸은 그 제목으로 이름을 얻는다', () => {
    render(
        <LoginLayout {...PROPS}>
            <button type='button'>GitHub로 계속하기</button>
        </LoginLayout>,
    )

    const loginRegion = screen.getByRole('region', { name: '로그인' })
    expect(within(loginRegion).getByRole('heading', { level: 1 }).textContent).toBe('로그인')
    expect(within(loginRegion).getByRole('button', { name: 'GitHub로 계속하기' })).toBeDefined()

    const features = within(screen.getByRole('region', { name: '주요 기능' })).getAllByRole('listitem')
    expect(features.map((feature) => within(feature).getByText(/일정$|링크$/).textContent)).toEqual(['날짜별 일정', '공개 링크'])
})

test('소개 대신 다른 내용을 오른쪽에, 덧붙일 구역을 로그인 구역 밖의 왼쪽에 놓는다', () => {
    render(
        <LoginLayout
            {...ACCOUNT_PROPS}
            aside={<section aria-label='최근 글' />}
            accountEnd={
                <section aria-label='로그인하면'>
                    <p>비밀 댓글</p>
                </section>
            }
        />,
    )

    expect(screen.getAllByRole('region').map((region) => region.getAttribute('aria-label'))).toEqual([null, '로그인하면', '최근 글'])
    expect(within(screen.getByRole('region', { name: '로그인' })).queryByText('비밀 댓글')).toBeNull()
})

test('밖에서 정한 제목 id 를 쓴다', () => {
    render(<LoginLayout {...PROPS} titleId='login-title' />)

    expect(screen.getByRole('heading', { level: 1 }).id).toBe('login-title')
    expect(screen.getByRole('region', { name: '로그인' }).getAttribute('aria-labelledby')).toBe('login-title')
})

test('소개의 제목은 자르지 않고 한 줄로 줄인 설명은 전체를 title 로 남긴다', () => {
    render(<LoginLayout {...PROPS} />)

    const [{ title, description }] = PROPS.features
    expect(screen.getByText(title).classList.contains('truncate')).toBe(false)
    expect(screen.getByText(description).getAttribute('title')).toBe(description)
})
