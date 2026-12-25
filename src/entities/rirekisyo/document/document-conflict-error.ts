import type { JapaneseResumeDocument } from '@entities/japanese-resume/japanese-resume.schema'

/** The document was changed elsewhere after the form had read it. `latest` is what is stored now. */
export class DocumentConflictError extends Error {
    readonly latest: JapaneseResumeDocument

    constructor(latest: JapaneseResumeDocument) {
        super('The document was changed elsewhere')
        this.name = 'DocumentConflictError'
        this.latest = latest
    }
}
