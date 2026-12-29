import { expect, test } from 'bun:test'
import { getProjectSummary } from '@entities/portfolio/project/get-project-summary'
import { getProject } from '@entities/portfolio/project/project'

const DESCRIPTION_MAX_LENGTH = 180

test('제목은 이름과 부제를 잇고 짧은 이름에서는 앞의 번호를 뺀다', () => {
    const project = getProject('02-kataru')
    if (!project) throw new Error('프로젝트가 없다')

    expect(getProjectSummary(project, 'ko')).toMatchObject({ name: 'kataru', title: 'kataru — SaaS 블로그 플랫폼' })
    expect(getProjectSummary(project, 'ja').title).toBe('kataru — SaaS型ブログプラットフォーム')
})

test('설명은 줄바꿈을 공백 하나로 바꾸고 180자에서 자른다', () => {
    const project = getProject('02-kataru')
    if (!project) throw new Error('프로젝트가 없다')
    const tagline = `첫 줄\n\n${'가'.repeat(DESCRIPTION_MAX_LENGTH)}`
    const { description } = getProjectSummary({ ...project, i18n: { ...project.i18n, ko: { ...project.i18n.ko, tagline } } }, 'ko')

    expect(description).toStartWith('첫 줄 가')
    expect(description).toHaveLength(DESCRIPTION_MAX_LENGTH)
})
