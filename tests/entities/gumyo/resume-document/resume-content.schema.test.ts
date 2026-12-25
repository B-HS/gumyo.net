import { expect, test } from 'bun:test'
import { createEmptyResumeContent, getResumeContentSchema } from '@entities/gumyo/resume-document/resume-content.schema'
import { RESUME_TYPES } from '@entities/japanese-resume/own-resume.schema'
import { createWebResume } from '@tests/support/create-web-resume'

test.each(RESUME_TYPES)('%s 의 빈 틀은 자기 스키마를 그대로 통과한다', (type) => {
    const content = createEmptyResumeContent(type)

    expect(getResumeContentSchema(type).parse(content)).toEqual(content)
})

test('일본식 이력서는 정해진 글자와 밑줄 이름만 받는다', () => {
    const schema = getResumeContentSchema('resume')
    const content = createEmptyResumeContent('resume')

    expect(schema.safeParse({ ...content, gender: '女', marital_status: '有', spouse_obligation: '無' }).success).toBe(true)
    expect(schema.safeParse({ ...content, gender: '여' }).error?.issues[0]?.path).toEqual(['gender'])
    expect(schema.safeParse({ ...content, marital_status: true }).error?.issues[0]?.path).toEqual(['marital_status'])
    expect(schema.safeParse({ ...content, name_furigana: undefined, nameFurigana: '' }).error?.issues[0]?.path).toEqual(['name_furigana'])
})

test('경력 기술서는 틀린 자리의 경로를 알린다', () => {
    const { error } = getResumeContentSchema('cv').safeParse({ ...createEmptyResumeContent('cv'), jobs: [{ title: 1 }] })

    expect(error?.issues.map(({ path }) => path.join('.'))).toContain('jobs.0.title')
    expect(error?.issues.map(({ path }) => path.join('.'))).toContain('jobs.0.period_from')
})

test('웹 이력서는 공통 스키마로 검사하고 다른 종류의 내용을 받지 않는다', () => {
    expect(getResumeContentSchema('web').parse(createWebResume())).toEqual(createWebResume())
    expect(getResumeContentSchema('web').safeParse(createEmptyResumeContent('cv')).success).toBe(false)
})
