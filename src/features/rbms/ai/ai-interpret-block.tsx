import type { ReactNode } from 'react'
import type { AiInterpretationMeta } from '@entities/rbms/ai/ai.schema'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'

type AiInterpretBlockProps<Input, Output> = {
    label: string
    /** Why the AI cannot be asked yet, or `null` when it can. */
    notice: { need: string } | null
    interpret: { isPending: boolean; error: unknown; mutate: (input: Input) => void }
    /** What the server needs to know to make the answer. */
    input: Input
    /** The newest answer, or `null` while there is none. */
    answer: (AiInterpretationMeta & { output: Output }) | null
    children: (output: Output) => ReactNode
}

/** End of an analysis panel: what is missing for the AI, the button that asks it, and its answer. */
export const AiInterpretBlock = <Input, Output>({ label, notice, interpret, input, answer, children }: AiInterpretBlockProps<Input, Output>) => (
    <>
        {notice === null ? null : <AiDataNotice need={notice.need} />}
        <AiInterpretSection
            label={label}
            meta={answer}
            isPending={interpret.isPending}
            error={interpret.error}
            isBlocked={notice !== null}
            onInterpret={() => interpret.mutate(input)}>
            {answer === null ? null : children(answer.output)}
        </AiInterpretSection>
    </>
)
