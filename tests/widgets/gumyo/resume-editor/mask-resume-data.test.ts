import { expect, test } from 'bun:test'
import { createEmptyResumeContent } from '@entities/gumyo/resume-document/resume-content.schema'
import { MASKED_VALUE, maskResumeData } from '@widgets/gumyo/resume-editor/mask-resume-data'

const SECRET = 'secret-value'
const CONTACT = { furigana: SECRET, postal: SECRET, address: SECRET, phone: SECRET, email: SECRET }
const SECRET_TEXT = { ko: SECRET, en: SECRET, jp: SECRET }

test('일본식 이력서의 연락처, 비상 연락처, 생년월일, 나이, 사진을 가린다', () => {
    const data = {
        ...createEmptyResumeContent('resume'),
        name: '이름',
        birthday_year: SECRET,
        birthday_month: SECRET,
        birthday_day: SECRET,
        age: SECRET,
        photo: SECRET,
        contact: CONTACT,
        emergency: { ...CONTACT, phone: '' },
        history: [{ year: '2020', month: '4', content: '입사' }],
    }
    const masked = maskResumeData('resume', data)

    expect(JSON.stringify(masked)).not.toContain(SECRET)
    expect(masked).toMatchObject({ name: '이름', history: data.history, contact: { phone: MASKED_VALUE }, emergency: { phone: '' } })
})

test('웹 이력서의 이메일, 생년월일, 사는 곳을 언어마다 가린다', () => {
    const content = createEmptyResumeContent('web')
    const data = { ...content, profile: { ...content.profile, firstName: '이름', email: SECRET, birthday: SECRET_TEXT, location: SECRET_TEXT } }
    const masked = maskResumeData('web', data)

    expect(JSON.stringify(masked)).not.toContain(SECRET)
    expect(masked).toMatchObject({ profile: { firstName: '이름', birthday: { ko: MASKED_VALUE } } })
})

test('종류에 없는 이름의 값은 깊은 곳에서도 가린다', () => {
    const content = createEmptyResumeContent('cv')
    const overview = [{ title: '제목', period: '', content: '', tech_stack: '', phone: SECRET }]
    const masked = maskResumeData('cv', { ...content, overview, address: { home: SECRET } })

    expect(JSON.stringify(masked)).not.toContain(SECRET)
    expect(masked).toMatchObject({ overview: [{ title: '제목', phone: MASKED_VALUE }], address: MASKED_VALUE })
})

test('모양이 다른 자료는 전부 가린다', () => {
    expect([{ name: SECRET }, [SECRET], SECRET, null].map((data) => maskResumeData('cv', data))).toEqual(Array(4).fill(MASKED_VALUE))
})
