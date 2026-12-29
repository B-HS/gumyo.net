import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { mockNextIntl } from '@tests/support/next-intl'
import { getProject, getProjects, getProjectScreenshots } from '@entities/portfolio/project/project'
import type { Project } from '@entities/portfolio/project/project.schema'
import messages from '@shared/portfolio/messages/ko.json'

mockNextIntl(messages)

const { A4Page } = await import('@features/portfolio/a4/a4-page')
const { CoverPage } = await import('@features/portfolio/a4/cover-page')
const { ScreenshotPage } = await import('@features/portfolio/a4/screenshot-page')

const readProject = (slug: string) => {
    const project = getProject(slug)
    if (project === null) throw new Error(`No project: ${slug}`)
    return project
}

const getHeadings = () => screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)

const createFirstPart = (project: Project) => ({ ...project, stack: [], links: [], i18n: { ...project.i18n, ko: { ...project.i18n.ko, notes: [] } } })

test('프로젝트의 구역을 정해진 순서로 보인다', () => {
    render(<A4Page project={readProject('12-flunti')} locale='ko' />)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Flunti')
    expect(getHeadings()).toEqual(['기술 스택', '만든 이유', '코멘트', '주요 특징', '맡은 역할', '비고'])
})

test('자료가 없는 구역은 숨기고 링크가 없으면 공개 불가라고 적는다', () => {
    render(<A4Page project={createFirstPart(readProject('02-kataru'))} locale='ko' />)

    expect(getHeadings()).toEqual(['만든 이유', '코멘트', '주요 특징'])
    expect(screen.queryAllByRole('link')).toEqual([])
    expect(screen.getByText('공개 불가')).toBeTruthy()
})

test('역따옴표로 감싼 글은 역따옴표 없이 코드로 보인다', () => {
    const { container } = render(<A4Page project={readProject('20-gumyo-net')} locale='ko' />)

    expect([...container.querySelectorAll('code')].map(({ textContent }) => textContent)).toContain('proxy.ts')
    expect(container.textContent).not.toContain('`')
})

test('인쇄 화면의 그림은 AutoPrint 가 나눠 받도록 미리 받지 않는다', () => {
    const project = readProject('12-flunti')
    render(
        <>
            <ScreenshotPage project={project} locale='ko' screenshots={getProjectScreenshots(project)} />
            <A4Page project={project} locale='ko' badgeLoading='lazy' />
        </>,
    )

    expect(new Set(screen.getAllByRole('img').map((image) => image.getAttribute('loading')))).toEqual(new Set(['lazy']))
})

test('표지에는 프로젝트가 종류마다 1번부터 있다', () => {
    const projects = getProjects()
    render(
        <CoverPage locale='ko' products={projects.filter(({ kind }) => kind === 'product')} toys={projects.filter(({ kind }) => kind === 'toy')} />,
    )

    const items = within(screen.getByRole('region', { name: 'Toy' })).getAllByRole('listitem')
    expect(items).toHaveLength(10)
    expect(items[0]?.textContent).toBe('01gumyo.net — 개인 사이트 16개를 담은 통합 웹 앱')
})

test('그림 쪽에는 앞의 네 장을 공개 주소로 넣는다', () => {
    const project = readProject('12-flunti')
    render(<ScreenshotPage project={project} locale='ko' screenshots={getProjectScreenshots(project)} />)

    const sources = screen.getAllByRole('img').map((image) => image.getAttribute('src'))
    expect(sources).toEqual(['01-main', '02-lecture', '03-lecture-detail', '04-roadmap'].map((name) => `/12-flunti/${name}.png`))
})
