'use client'

import type { FC } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { SwitchField } from '@shared/ui/switch-field'

const FLAG_FIELDS = [
    { name: 'isNotice', label: '공지로 고정', description: '홈 공지 구역과 목록 카드에 NOTICE 표식이 붙습니다.' },
    { name: 'isHide', label: '목록에서 숨김', description: '목록과 검색에서 빠지고 관리자만 열 수 있습니다.' },
    { name: 'isComment', label: '댓글 허용', description: '끄면 이미 달린 댓글은 보이고 새 댓글은 받지 않습니다.' },
] as const

export const EditorVisibilityFields: FC = () => {
    const { control } = useFormContext<EditorFormValues>()

    return (
        <ul className='flex flex-col'>
            {FLAG_FIELDS.map(({ name, label, description }) => (
                <li key={name} className='border-b border-border px-3.5 py-3 last:border-b-0'>
                    <Controller
                        control={control}
                        name={name}
                        render={({ field }) => (
                            <SwitchField
                                ref={field.ref}
                                id={`editor-flag-${name}`}
                                label={label}
                                description={description}
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                onBlur={field.onBlur}
                            />
                        )}
                    />
                </li>
            ))}
        </ul>
    )
}
