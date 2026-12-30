'use client'

import { useId, useRef, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Marker } from '@sharpening/core/components/marker'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { createLineFinder, type JsonIssue } from '@features/gumyo/json-editor/json-issue'
import { CountText } from '@shared/ui/count-text'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SectionBar } from '@shared/ui/section-bar'

export type JsonEditorProps = {
    value: string
    title?: string
    isReadOnly?: boolean
    issues?: readonly JsonIssue[]
    onChange?: (value: string) => void
}

const TEXT_CLASS = 'col-start-1 row-start-1 min-w-0 py-3 font-mono text-xs leading-5 break-all whitespace-pre-wrap'
const LINE_INSET_CLASS = 'ps-13 pe-3.5'
const NO_ISSUES: readonly JsonIssue[] = []

const locateIssues = (value: string, issues: readonly JsonIssue[]) => {
    if (issues.length === 0) return []

    const findLine = createLineFinder(value)
    return issues.map((issue) => ({ ...issue, line: issue.line ?? (issue.path ? findLine(issue.path) : 1) }))
}

/**
 * JSON text with line numbers that takes all the height left on the screen. The Tab key leaves it as in any other field.
 * An issue without a line gets the line of its path. Pressing an issue selects that line.
 */
export const JsonEditor: FC<JsonEditorProps> = ({ value, title = 'JSON', isReadOnly = false, issues = NO_ISSUES, onChange }) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const linesRef = useRef<HTMLDivElement>(null)

    const titleId = useId()
    const issuesId = useId()

    const lines = value.split('\n')
    const locatedIssues = locateIssues(value, issues)
    const issueLines = new Set(locatedIssues.map(({ line }) => line))
    const hasIssues = locatedIssues.length > 0

    const selectLine = (line: number) => {
        const start = lines.slice(0, line - 1).reduce((offset, content) => offset + content.length + 1, 0)

        textareaRef.current?.focus({ preventScroll: true })
        textareaRef.current?.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0))
        linesRef.current?.children[line - 1]?.scrollIntoView({ block: 'center' })
    }

    return (
        <section data-slot='json-editor' aria-labelledby={titleId} className='flex min-w-0 grow flex-col border-b border-border bg-card'>
            <SectionBar title={title} titleId={titleId} end={<CountText value={lines.length} unit='줄' className='self-center px-3.5' />} />
            <div dir='ltr' className='relative grid min-h-96 grow'>
                <div aria-hidden='true' className='absolute inset-y-0 inset-s-0 w-10 border-e border-border bg-background' />
                <div ref={linesRef} aria-hidden='true' className={TEXT_CLASS}>
                    {lines.map((content, index) => {
                        const hasIssue = issueLines.has(index + 1)

                        return (
                            <div key={index} className={cn('relative', LINE_INSET_CLASS, hasIssue && 'bg-destructive/15')}>
                                <span
                                    className={cn(
                                        'absolute inset-s-0 w-10 pe-2 text-end text-2xs leading-5 tabular-nums',
                                        hasIssue ? 'font-medium text-destructive' : 'text-muted-foreground',
                                    )}>
                                    {index + 1}
                                </span>
                                <span className='invisible'>{content === '' ? ' ' : content}</span>
                            </div>
                        )
                    })}
                </div>
                <Textarea
                    ref={textareaRef}
                    value={value}
                    readOnly={isReadOnly}
                    aria-labelledby={titleId}
                    aria-invalid={hasIssues}
                    aria-describedby={hasIssues ? issuesId : undefined}
                    autoCapitalize='none'
                    autoComplete='off'
                    spellCheck={false}
                    className={cn(
                        TEXT_CLASS,
                        LINE_INSET_CLASS,
                        'relative resize-none overflow-hidden rounded-none border-0 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                    )}
                    onChange={(event) => onChange?.(event.target.value)}
                />
            </div>
            {hasIssues ? (
                <ScrollFrame
                    id={issuesId}
                    role='status'
                    className='max-h-36 shrink-0 border-t border-border bg-card md:sticky md:bottom-0'
                    contentClassName='flex flex-col'>
                    {locatedIssues.map(({ line, column, path, message }) => (
                        <Button
                            key={`${line} ${column ?? ''} ${path ?? ''} ${message}`}
                            type='button'
                            variant='ghost'
                            className='h-auto min-h-9 shrink-0 justify-start gap-2.5 rounded-none border-0 border-b border-border px-3.5 py-2 text-start text-xs leading-4 font-normal whitespace-normal last:border-b-0'
                            onClick={() => selectLine(line)}>
                            <Marker
                                tone='destructive'
                                label={column === undefined ? `${line}번째 줄` : `${line}번째 줄 ${column}번째 칸`}
                                className='shrink-0 text-destructive'
                            />
                            {path ? <span className='font-mono text-2xs wrap-anywhere text-muted-foreground'>{path}</span> : null}
                            <span className='min-w-0 wrap-anywhere'>{message}</span>
                        </Button>
                    ))}
                </ScrollFrame>
            ) : null}
        </section>
    )
}
