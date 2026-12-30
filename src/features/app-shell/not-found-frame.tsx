import type { FC, ReactNode } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export type NotFoundFrameProps = {
    /** Name of the kind of page, which the page bar shows. */
    pageTitle: string
    title: string
    description: string
    /** Where to go instead, such as a button with a link. */
    action: ReactNode
}

/** Page inside the shell that says that an item, such as a chart or a post, is not there. */
export const NotFoundFrame: FC<NotFoundFrameProps> = ({ pageTitle, title, description, action }) => (
    <PageFrame title={pageTitle}>
        <NotFoundNotice headingTag='h2' title={title} description={description}>
            {action}
        </NotFoundNotice>
    </PageFrame>
)
