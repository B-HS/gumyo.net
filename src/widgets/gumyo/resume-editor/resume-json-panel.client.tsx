'use client'

import { TriangleAlert } from 'lucide-react'
import type { FC } from 'react'
import { type Control, useController } from 'react-hook-form'
import { JsonEditor } from '@features/gumyo/json-editor/json-editor.client'
import type { JsonIssue } from '@features/gumyo/json-editor/json-issue'
import { ActionAlert } from '@shared/ui/action-alert'
import type { ResumeFormValues } from '@widgets/gumyo/resume-editor/resume-form.schema'

type ResumeJsonPanelProps = {
    control: Control<ResumeFormValues>
    issues: readonly JsonIssue[]
    droppedPaths: readonly string[]
    isLocked: boolean
    onEdit: () => void
}

const SHOWN_PATH_COUNT = 5

const formatPaths = (paths: readonly string[]) => {
    const shownText = paths.slice(0, SHOWN_PATH_COUNT).join(', ')
    return paths.length > SHOWN_PATH_COUNT ? `${shownText} 외 ${paths.length - SHOWN_PATH_COUNT}개` : shownText
}

export const ResumeJsonPanel: FC<ResumeJsonPanelProps> = ({ control, issues, droppedPaths, isLocked, onEdit }) => {
    const { field } = useController({ control, name: 'json' })

    const handleChange = (json: string) => {
        field.onChange(json)
        onEdit()
    }

    return (
        <>
            {droppedPaths.length > 0 ? (
                <div className='shrink-0 border-b border-border bg-background p-3.5'>
                    <ActionAlert
                        variant='warning'
                        icon={<TriangleAlert />}
                        title='내용을 저장하면 빠지는 항목이 있습니다'
                        description={`이 종류의 이력서에 없는 이름입니다: ${formatPaths(droppedPaths)}`}
                    />
                </div>
            ) : null}
            <JsonEditor value={field.value} isReadOnly={isLocked} issues={issues} onChange={handleChange} />
        </>
    )
}
