import { expect, test } from 'bun:test'
import { getProject, getProjects } from '@entities/portfolio/project/project'
import { createHomeJsonLd } from '@features/portfolio/json-ld/create-home-json-ld'
import { createProjectJsonLd } from '@features/portfolio/json-ld/create-project-json-ld'

const ORIGIN = 'https://pf.hyns.dev'

test('첫 화면은 프로젝트를 보이는 순서와 언어로 싣는다', () => {
    const graph = createHomeJsonLd({ projects: getProjects(), locale: 'ja', description: '説明', ownerName: 'ビョン・ヒョンソク' })

    expect(graph.map((node) => node['@type'])).toEqual(['WebSite', 'Person', 'CollectionPage'])
    expect(graph[2]).toMatchObject({
        url: `${ORIGIN}/ja`,
        inLanguage: 'ja',
        isPartOf: { '@id': `${ORIGIN}/#website` },
        mainEntity: {
            numberOfItems: 19,
            itemListElement: expect.arrayContaining([{ '@type': 'ListItem', 'position': 1, 'name': 'Flunti', 'url': `${ORIGIN}/ja/12-flunti` }]),
        },
    })
})

test('프로젝트 화면은 작품과 위치를 싣고 그림을 절대 주소로 적는다', () => {
    const project = getProject('03-badge')
    if (project === null) throw new Error('No project')

    const [page, breadcrumb] = createProjectJsonLd(project, 'ko')

    expect(page).toMatchObject({
        '@type': 'WebPage',
        'url': `${ORIGIN}/ko/03-badge`,
        'mainEntity': {
            '@type': 'CreativeWork',
            'name': 'Badge',
            'image': [`${ORIGIN}/03-badge/01-main.png`, `${ORIGIN}/03-badge/02-example.png`],
            'author': { '@id': `${ORIGIN}/#person`, 'name': 'Hyunseok Byun' },
        },
    })
    expect(breadcrumb).toMatchObject({ itemListElement: [{ item: `${ORIGIN}/ko` }, { name: 'Badge', item: `${ORIGIN}/ko/03-badge` }] })
})

test('기술이 없는 프로젝트에는 keywords 가 없다', () => {
    const project = getProject('17-inner-admin')
    if (project === null) throw new Error('No project')

    expect(createProjectJsonLd(project, 'ko')[0]?.mainEntity).not.toHaveProperty('keywords')
})
