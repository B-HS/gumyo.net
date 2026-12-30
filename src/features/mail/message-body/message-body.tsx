'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { SandboxedHtml } from '@features/mail/message-body/sandboxed-html'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type MessageBodyProps = Omit<ComponentProps<typeof SandboxedHtml>, 'html'> & {
    htmlContent: string | null
    textContent: string | null
}

/** Body of a message. Hidden text of a message is measured at the width of the `data-mail-body` box. */
export const MessageBody: FC<MessageBodyProps> = ({ htmlContent, textContent, ...props }) => {
    const t = useTranslations('mail')

    if (htmlContent) {
        return (
            <ScrollFrame data-mail-body orientation='horizontal' viewportClassName='px-4 py-4'>
                <SandboxedHtml html={htmlContent} {...props} />
            </ScrollFrame>
        )
    }

    if (textContent) {
        return (
            <div className='px-4 py-4'>
                <pre className='font-sans text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere'>{textContent}</pre>
            </div>
        )
    }

    return <div className='flex flex-1 items-center justify-center p-6 text-xs text-muted-foreground'>{t('noContent')}</div>
}
