import { describe, expect, test } from 'bun:test'
import { sanitizeSnippet } from '@shared/mail/lib/sanitize-snippet'

describe('sanitizeSnippet', () => {
    test('HTML 태그를 제거한다', () => {
        expect(sanitizeSnippet('<br>')).toBe('')
        expect(sanitizeSnippet('<div>content</div>')).toBe('content')
    })

    test('HTML 엔티티를 디코딩한다', () => {
        expect(sanitizeSnippet('hello&nbsp;world')).toBe('hello world')
        expect(sanitizeSnippet('&amp;')).toBe('&')
        expect(sanitizeSnippet('&lt;')).toBe('<')
        expect(sanitizeSnippet('&gt;')).toBe('>')
        expect(sanitizeSnippet('&quot;')).toBe('"')
        expect(sanitizeSnippet('&#39;')).toBe("'")
    })

    test('이모지와 한 번 더 이스케이프한 글자를 바르게 디코딩한다', () => {
        expect(sanitizeSnippet('&#128512; &#x1F600;')).toBe('\u{1F600} \u{1F600}')
        expect(sanitizeSnippet('&amp;lt;')).toBe('&lt;')
    })

    test('Markdown 이미지를 alt 텍스트로 변환한다', () => {
        expect(sanitizeSnippet('![alt](https://example.com/image.png)')).toBe('alt')
    })

    test('Markdown 이미지에 alt가 없으면 제거한다', () => {
        expect(sanitizeSnippet('![](https://example.com/image.png)')).toBe('')
    })

    test('Markdown 링크를 텍스트로 변환한다', () => {
        expect(sanitizeSnippet('[text](https://example.com)')).toBe('text')
    })

    test('볼드/이탤릭 마크다운을 제거한다', () => {
        expect(sanitizeSnippet('**bold**')).toBe('bold')
        expect(sanitizeSnippet('*italic*')).toBe('italic')
    })

    test('헤더 마크다운을 제거한다', () => {
        expect(sanitizeSnippet('# Header')).toBe('Header')
        expect(sanitizeSnippet('## Header')).toBe('Header')
        expect(sanitizeSnippet('### Header')).toBe('Header')
    })

    test('인용문을 제거한다', () => {
        expect(sanitizeSnippet('> quote')).toBe('quote')
    })

    test('코드블록을 제거한다', () => {
        expect(sanitizeSnippet('`inline code`')).toBe('inline code')
        expect(sanitizeSnippet('```\ncode block\n```')).toBe('code block')
    })

    test('연속 공백을 하나로 정리한다', () => {
        expect(sanitizeSnippet('hello    world')).toBe('hello world')
    })

    test('빈 문자열은 빈 문자열을 반환한다', () => {
        expect(sanitizeSnippet('')).toBe('')
    })

    test('일반 텍스트는 그대로 반환한다', () => {
        expect(sanitizeSnippet('hello world')).toBe('hello world')
    })

    test('복합 케이스: HTML과 Markdown이 혼합된 경우를 처리한다', () => {
        const input = '<div>**bold** and [link](https://example.com) &amp; ![img](url)</div>'
        const result = sanitizeSnippet(input)
        expect(result).toBe('bold and link & img')
    })

    test('<style> 블록을 제거한다', () => {
        expect(sanitizeSnippet('<style>.foo{color:red}</style>hello')).toBe('hello')
        expect(sanitizeSnippet('<style type="text/css">body{margin:0}</style>content')).toBe('content')
    })

    test('CSS 규칙 패턴을 제거한다', () => {
        const input =
            '.custom-abc123{margin:20px;font-family:system-ui,-apple-system,BlinkMacSystemFont,SF Pro,Segoe UI,Helvetica Neue,Helvetica,Arial,sans-serif;color:rgb(51, 51, 51);line-height:23px;padding:20px;}'
        expect(sanitizeSnippet(input)).toBe('')
    })

    test('CSS 규칙 뒤에 잘린 선택자를 함께 제거한다', () => {
        const input =
            '.custom-abc123{margin:20px;font-family:system-ui,-apple-system,BlinkMacSystemFont,SF Pro,Segoe UI,Helvetica Neue,Helvetica,Arial,sans-serif;color:rgb(51, 51, 51);line-height:23px;padding:20px;}.custom'
        expect(sanitizeSnippet(input)).toBe('')
    })

    test('CSS 속성 패턴을 제거한다', () => {
        expect(sanitizeSnippet('margin:20px;font-family:system-ui,-apple-system;')).toBe('')
    })

    test('잘린 CSS 선택자(하이픈 포함)를 제거한다', () => {
        expect(sanitizeSnippet('.custom-abc123')).toBe('')
        expect(sanitizeSnippet('#my-id-123')).toBe('')
    })

    test('꺾쇠 괄호로 감싼 URL을 제거한다', () => {
        expect(sanitizeSnippet('삭제\n<https://example.com/track/abc?id=abc')).toBe('삭제')
    })

    test('URL 제거 후 남은 빈 대괄호를 정리한다', () => {
        expect(sanitizeSnippet('[https://example.com/image.png]텍스트')).toBe('텍스트')
    })

    describe('메일에서 자주 보이는 구조', () => {
        test('영수증 - CSS만 있는 snippet을 빈 문자열로 처리한다', () => {
            const input =
                '.custom-abc123{margin:20px;font-family:system-ui,-apple-system,BlinkMacSystemFont,SF Pro,Segoe UI,Helvetica Neue,Helvetica,Arial,sans-serif;color:rgb(51, 51, 51);line-height:23px;padding:20px;}.custom'
            expect(sanitizeSnippet(input)).toBe('')
        })

        test('결제 안내 - CSS 규칙을 제거하고 본문만 남긴다', () => {
            const input =
                '\n\n    \n    \n    [Example Shop] 정기 결제 내역을 알려 드립니다\n    \n        body {\n            margin: 0;\n            padding: 0\n        }\n        html,\n        body {\n            height: 100%\n        }\n    \n\n\n\n    \n    '
            expect(sanitizeSnippet(input)).toBe('[Example Shop] 정기 결제 내역을 알려 드립니다')
        })

        test('보안 알림 - 꺾쇠 URL을 제거한다', () => {
            const input =
                '이 메일은 user@example.com 주소로 보낸 보안 알림의 사본입니다. recovery@example.com 주소는 이 계정의\n복구 주소입니다. 등록한 적이 없다면 삭제\n<https://example.com/track/abc?id=abc'
            expect(sanitizeSnippet(input)).toBe(
                '이 메일은 user@example.com 주소로 보낸 보안 알림의 사본입니다. recovery@example.com 주소는 이 계정의 복구 주소입니다. 등록한 적이 없다면 삭제',
            )
        })

        test('인증 코드 - 본문 텍스트를 유지한다', () => {
            const input =
                'Example Shop 인증 코드\n\n\n\n\n\n\n\n\n\nExample Shop 회원님,\n\nuser@example.com 계정의 로그인 요청을 받았습니다. 인증 코드는 다음과 같습니다.\n\n\n000000\n\n\n직접 요청하지 않았다면 다른 사람이 user@example.com 계정으로 로그인하려고 시도하는 것일'
            expect(sanitizeSnippet(input)).toBe(
                'Example Shop 인증 코드 Example Shop 회원님, user@example.com 계정의 로그인 요청을 받았습니다. 인증 코드는 다음과 같습니다. 000000 직접 요청하지 않았다면 다른 사람이 user@example.com 계정으로 로그인하려고 시도하는 것일',
            )
        })

        test('소식지 - Markdown 링크를 텍스트로 변환한다', () => {
            const input =
                '[Example News LOGO](https://example.com/)\n\n[Sample Collections Feb 2026](https://example.com/news/?id=abc)\n\n新規のSample Collectionを追加\n\nExample News（サンプル）は、'
            expect(sanitizeSnippet(input)).toBe(
                'Example News LOGO Sample Collections Feb 2026 新規のSample Collectionを追加 Example News（サンプル）は、',
            )
        })

        test('소식지 - 대괄호 텍스트와 URL을 처리한다', () => {
            const input =
                'Example News Logo\n\n[ITEM26]\nhttps://example.com/track/abc-item-26?email=*|EMAIL|*\n\n[ITEM26]\nhttps://example.com/track/abc-it'
            expect(sanitizeSnippet(input)).toBe('Example News Logo [ITEM26] [ITEM26]')
        })

        test('소식지 - URL을 제거하고 텍스트만 남긴다', () => {
            const input =
                '\n\n[https://example.com/track/abc]\n\nExample News Logo\n[https://example.com/images/favicon-96x96.png]https://example.com/track/abc/'
            expect(sanitizeSnippet(input)).toBe('Example News Logo')
        })

        test('일본어 광고 - 닫히지 않은 대괄호 URL을 제거한다', () => {
            const input = 'メールが正しく表示されない場合は こちら\n[https://example.com/track/abc?1A-100B-200C-3def-4D-5E-600F-7gh-12'
            expect(sanitizeSnippet(input)).toBe('メールが正しく表示されない場合は こちら')
        })

        test('카드 안내 - 대괄호 URL과 본문을 처리한다', () => {
            const input =
                ' \n\n  Example Shop\n[https://example.com/images/sample_item/top_logo.gif]  \n예시상점 안내  \n\n[https://example.com/images/main_img_2026_03.png]\n \n\n  예시상점ZERO('
            expect(sanitizeSnippet(input)).toBe('Example Shop 예시상점 안내 예시상점ZERO(')
        })

        test('제품 소개 - 이미지 alt 텍스트를 유지한다', () => {
            const input =
                'Example News Logo\n\nProduct 1\n\nProduct sub image 1\n\nSample Speaker: First Short Line, Second Short Line.\n\nSample Speaker: First Short Line, Second Short Line.\n\nSample Engine｜Studio Grade Hi-'
            expect(sanitizeSnippet(input)).toBe(
                'Example News Logo Product 1 Product sub image 1 Sample Speaker: First Short Line, Second Short Line. Sample Speaker: First Short Line, Second Short Line. Sample Engine｜Studio Grade Hi-',
            )
        })
    })
})
