import { describe, expect, test } from 'bun:test'
import { addTags, moveMarkdown, readMarkdownFacts, writePlainText } from '@entities/memo/transfer/read-markdown'

const ADDRESS = new Map([
    ['b%20page.md', '/app/p/b'],
    ['cat.png', '/app/f/cat'],
    ['report.pdf', '/app/f/report'],
])
const move = (markdown: string) =>
    moveMarkdown(markdown, {
        resolve: (address) => (address.startsWith('https://') ? address : (ADDRESS.get(address) ?? null)),
        isPicture: (address) => address === '/app/f/cat' || address.startsWith('https://'),
    })

describe('파일의 앞부분', () => {
    test('첫 줄의 제목을 떼어 낸다', () => {
        const { title, body } = readMarkdownFacts('# 여행 **준비** \\#1\n\n본문\n\n# 다른 제목\n')
        expect(title).toBe('여행 준비 #1')
        expect(body).toBe('본문\n\n# 다른 제목\n')
    })

    test('앞에 적은 것에서 제목, 태그, 날짜를 읽는다', () => {
        const facts = readMarkdownFacts(
            "---\ntitle: '환전'\ntags:\n  - 여행\n  - 일 정리\ncreated: 2026-01-02T03:04:05Z\nother: 1\n---\n\n# 다른 제목\n본문",
        )
        expect(facts).toEqual({
            title: '환전',
            tags: ['여행', '일 정리'],
            createdAt: '2026-01-02T03:04:05.000Z',
            updatedAt: null,
            body: '# 다른 제목\n본문',
        })
        expect(readMarkdownFacts('---\ntags: [a, "b"]\n---\n글').tags).toEqual(['a', 'b'])
        expect(addTags('본문\n', ['#여행', '일 정리', '여행'])).toBe('본문\n\n#여행 #일-정리')
    })

    test('제목이 없으면 없다고 한다', () => {
        expect(readMarkdownFacts('본문만\n')).toMatchObject({ title: null, body: '본문만\n' })
    })
})

describe('링크 옮기기', () => {
    test('메모, 그림, 파일의 주소를 바꾸고 없는 곳의 링크는 글만 남긴다', () => {
        expect(move('[**B** 메모](b%20page.md "x")와 ![고양이](cat.png)\n\n![보고서](report.pdf) [없음](gone.md) [밖](https://a.example)')).toBe(
            '[**B** 메모](/app/p/b)와 ![고양이](/app/f/cat)\n\n[보고서](/app/f/report) 없음 [밖](https://a.example)',
        )
    })

    test('코드 안의 것은 그대로 둔다', () => {
        const text = '`[a](cat.png)`\n\n```md\n![a](cat.png)\n<aside>\n```\n'
        expect(move(text)).toBe(text)
    })

    test('그림을 감싼 링크와 따로 적은 주소', () => {
        expect(move('[![a](cat.png)](gone.md)\n\n[표][1]\n\n[1]: b%20page.md\n')).toBe('![a](/app/f/cat)\n\n[표][1]\n\n[1]: /app/p/b\n')
    })

    test('hub 가 모르는 태그를 마크다운으로 바꾼다', () => {
        expect(
            move(
                '글 <span style="color:red">빨강</span> <u>밑줄</u> <img src="cat.png" alt="고양이">\n\n<p align="center"><img src="cat.png"></p>\n',
            ),
        ).toBe('글 빨강 <u>밑줄</u> ![고양이](/app/f/cat)\n\n![](/app/f/cat)\n')
        expect(move('<details open><summary>더 <b>보기</b></summary>\n\n속\n\n</details>\n')).toBe(
            '<details>\n<summary>더 보기</summary>\n\n속\n\n</details>\n',
        )
        expect(move('<columns>\n\n<column>\n\n왼쪽\n\n</column>\n\n</columns>\n')).toBe('<columns>\n\n<column>\n\n왼쪽\n\n</column>\n\n</columns>\n')
    })

    test('Notion 의 콜아웃은 인용이 된다', () => {
        expect(move('<aside>\n💡 알림\n\n- 하나\n\n</aside>\n\n끝')).toBe('> 💡 알림\n>\n> - 하나\n\n끝')
    })
})

describe('그냥 글', () => {
    test('줄과 빈 줄을 지키고 마크다운의 표시로 읽히지 않게 한다', () => {
        expect(writePlainText('# 제목 아님\r\n둘째 줄\r\n\r\n\r\n- 목록 아님 *별*\n')).toBe('\\# 제목 아님\\\n둘째 줄\n\n\\- 목록 아님 \\*별\\*\n')
    })
})
