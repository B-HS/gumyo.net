import type { MarkdownLabels } from '@features/markdown/markdown.type'

export const KOREAN_MARKDOWN_LABELS = {
    footnotes: '각주',
    footnoteBackLink: '본문의 {number}번 각주 위치로 돌아가기',
    headingLink: '{heading} 섹션 링크',
    checked: '완료',
    unchecked: '미완료',
    imageFallback: '이미지를 불러올 수 없습니다',
} as const satisfies MarkdownLabels
