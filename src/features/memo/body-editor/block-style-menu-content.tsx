'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenuContent } from '@sharpening/core/components/dropdown-menu'
import { runBlockCommand } from '@features/memo/body-editor/body-shortcuts'
import type { useBlockStyle } from '@features/memo/body-editor/use-block-style'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

type BlockStyleMenuContentProps = ReturnType<typeof useBlockStyle> & { editor: Editor; side?: 'top' }

/** What the block at the cursor can become. The focus stays in the text. */
export const BlockStyleMenuContent: FC<BlockStyleMenuContentProps> = ({ editor, style, options, side }) => {
    const t = useTranslations('memo')

    return (
        <DropdownMenuContent align='start' side={side} onCloseAutoFocus={(event) => event.preventDefault()}>
            <RadioMenuGroup aria-label={t('blockStyle')} value={style} options={options} onChange={(id) => void runBlockCommand(editor, id)} />
        </DropdownMenuContent>
    )
}
