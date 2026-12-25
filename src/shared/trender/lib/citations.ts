const CITATION_PATTERN = /\[#(\d+)\]/g

type Citation = { number: number; articleId: number }

/** Links `[#1]` in a report to the cited article. A number without a citation stays as text. */
export const linkifyCitations = (markdown: string, citations: readonly Citation[]) => {
    const articleIds = new Map(citations.map(({ number, articleId }) => [number, articleId]))

    return markdown.replace(CITATION_PATTERN, (reference: string, number: string) => {
        const articleId = articleIds.get(Number(number))
        return articleId === undefined ? reference : `[\\[#${number}\\]](/article/${articleId})`
    })
}
