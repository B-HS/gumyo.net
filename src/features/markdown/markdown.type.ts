export type BodyImageMeta = { url: string; width: number; height: number }

/**
 * Texts of a rendered body. `headingLink` takes `{heading}` and `footnoteBackLink` takes `{number}`.
 */
export type MarkdownLabels = {
    footnotes: string
    footnoteBackLink: string
    headingLink: string
    checked: string
    unchecked: string
    imageFallback: string
}
