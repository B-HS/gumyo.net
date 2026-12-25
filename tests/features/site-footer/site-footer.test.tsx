import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { SiteFooter } from '@features/site-footer/site-footer'
import { getKstYear } from '@shared/lib/date'

const NEW_TAB_HINT = '(새 탭)'
const TOOLS = {
    id: 'tools',
    eyebrow: 'TOOLS',
    title: '도구',
    hostClassName: 'xl:block',
    links: [
        { href: 'https://docs.example.com/', label: 'Docs', isExternal: true },
        { href: 'mailto:haneul@example.com', label: '메일' },
    ],
}

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a data-link='' {...props} />

describe('SiteFooter', () => {
    test('저작권 줄에 서울 시간의 연도와 이름이 있다', () => {
        render(<SiteFooter owner='Haneul Kim' />)

        expect(screen.getByRole('contentinfo').textContent).toBe(`© ${getKstYear()}Haneul Kim`)
        expect(screen.queryByRole('navigation')).toBeNull()
    })

    test('이름의 링크는 자신만 말줄임하고 초점 선을 자르는 부모가 없다', () => {
        render(<SiteFooter owner='Haneul Kim' ownerHref='/about' linkComponent={PlainLink} />)
        const link = screen.getByRole('link', { name: 'Haneul Kim' })

        expect([link.getAttribute('href'), link.classList.contains('truncate'), link.parentElement?.closest('.truncate') === null]).toEqual([
            '/about',
            true,
            true,
        ])
        expect(screen.getByRole('contentinfo').textContent).toBe(`© ${getKstYear()}Haneul Kim`)
    })

    test('공개 화면 링크는 이름 있는 묶음에 있고 넘긴 링크 컴포넌트로 이동한다', () => {
        render(
            <SiteFooter owner='Haneul Kim' navLabel='공개 페이지' links={[{ href: '/developers', label: '개발자 API' }]} linkComponent={PlainLink} />,
        )
        const link = within(screen.getByRole('navigation', { name: '공개 페이지' })).getByRole('link', { name: '개발자 API' })

        expect([link.getAttribute('href'), link.hasAttribute('data-link'), link.hasAttribute('target')]).toEqual(['/developers', true, false])
    })

    test('바깥 링크만 새 탭으로 열고 안내를 읽힌다', () => {
        render(<SiteFooter owner='Haneul Kim' sections={[TOOLS]} newTabHint={NEW_TAB_HINT} linkComponent={PlainLink} />)
        const section = within(screen.getByRole('navigation', { name: '도구' }))
        const [docs, mail] = section.getAllByRole('link')

        expect([docs.getAttribute('target'), docs.getAttribute('rel'), docs.textContent?.endsWith(NEW_TAB_HINT)]).toEqual([
            '_blank',
            'noopener noreferrer',
            true,
        ])
        expect([mail.hasAttribute('target'), mail.textContent]).toEqual([false, '메일haneul@example.com'])
        expect(section.getByText('docs.example.com')).toBeDefined()
    })

    test('링크가 없는 묶음은 그리지 않는다', () => {
        render(<SiteFooter owner='Haneul Kim' sections={[{ id: 'about', title: '소개', links: [] }, TOOLS]} newTabHint={NEW_TAB_HINT} />)

        expect(screen.getAllByRole('navigation')).toHaveLength(1)
        expect(screen.queryByRole('heading', { name: '소개' })).toBeNull()
    })
})
