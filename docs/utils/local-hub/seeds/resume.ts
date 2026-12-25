type Localized = { ko: string; en: string; jp: string }
type Company = {
    name: Localized
    period: Localized
    location: Localized
    role: Localized
    projects: { title: Localized; description: Localized[]; skills: string[]; site: string }[]
}
export type WebResume = {
    workExperiences: Company[]
    skillGroups: { name: Localized; items: string[] }[]
    additionalExperiences: { period: Localized; description: Localized }[]
}

const COMPANY_COUNT = 5
const PROJECT_COUNT = 3
const LAST_YEAR = 2019
const SITE = 'https://example.test'

const DESCRIPTIONS: Localized[] = [
    {
        ko: '화면을 나누는 기준을 정하고 목록과 상세를 옮겼다. 첫 화면이 뜨는 시간을 3초에서 1초로 줄였다.',
        en: 'Set the rules for splitting pages and moved the lists and details. The first page now appears in one second instead of three.',
        jp: '画面を分ける基準を決め、一覧と詳細を移した。最初の画面が出るまでの時間を3秒から1秒に縮めた。',
    },
    {
        ko: '반복해서 만들던 입력 폼을 공통 조각으로 묶고 오류 문구를 한곳에서 관리하게 했다.',
        en: 'Collected the forms that every page had rebuilt into shared parts, with all error messages kept in one place.',
        jp: '画面ごとに作り直していた入力フォームを共通の部品にまとめ、エラー文を一か所で管理するようにした。',
    },
    {
        ko: '배포 전에 화면을 찍어 비교하는 검사를 넣어 의도하지 않은 변경을 먼저 찾았다.',
        en: 'Added a check that compares screenshots before each release, which finds unintended changes first.',
        jp: '公開の前に画面を撮って比べる検査を加え、意図しない変更を先に見つけられるようにした。',
    },
]

const createProject = (company: number, project: number) => ({
    title: { ko: `과제 ${company}-${project}`, en: `Project ${company}-${project}`, jp: `課題 ${company}-${project}` },
    description: DESCRIPTIONS,
    skills: ['TypeScript', 'React', 'MySQL'],
    site: SITE,
})

const createCompany = (company: number): Company => {
    const period = `${LAST_YEAR - company * 2} - ${LAST_YEAR - company * 2 + 1}`
    return {
        name: { ko: `이전 회사 ${company}`, en: `Former company ${company}`, jp: `以前の会社 ${company}` },
        period: { ko: period, en: period, jp: period },
        location: { ko: '서울', en: 'Seoul', jp: 'ソウル' },
        role: { ko: '프론트엔드 개발자', en: 'Frontend developer', jp: 'フロントエンド開発者' },
        projects: Array.from({ length: PROJECT_COUNT }, (_, index) => createProject(company, index + 1)),
    }
}

export const createLongResume = <Resume extends WebResume>(resume: Resume): Resume => ({
    ...resume,
    workExperiences: [...resume.workExperiences, ...Array.from({ length: COMPANY_COUNT }, (_, index) => createCompany(index + 1))],
    skillGroups: [
        ...resume.skillGroups,
        { name: { ko: '화면', en: 'Frontend', jp: '画面' }, items: ['React', 'Next.js', 'Tailwind CSS', 'TanStack Query'] },
        { name: { ko: '서버', en: 'Backend', jp: 'サーバー' }, items: ['Hono', 'Drizzle', 'MySQL', 'Redis'] },
    ],
    additionalExperiences: [
        ...resume.additionalExperiences,
        {
            period: { ko: '2012', en: '2012', jp: '2012' },
            description: { ko: '학교 전시 안내 화면 제작', en: 'Built a guide for a school exhibition', jp: '学校の展示案内を制作' },
        },
    ],
})
