import type { FC, PropsWithChildren } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'

export const createComposeWrapper = () => {
    const MailWrapper = createMailWrapper()
    const ComposeWrapper: FC<PropsWithChildren> = ({ children }) => (
        <MailWrapper>
            <TooltipProvider delayDuration={0}>{children}</TooltipProvider>
        </MailWrapper>
    )
    return ComposeWrapper
}
