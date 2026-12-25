import type { FC } from 'react'
import { PageFrame, type PageFrameProps } from '@features/app-shell/page-frame'
import { ConsoleTabs } from '@features/gumyo/console-tabs/console-tabs'

type ConsolePageProps = Omit<PageFrameProps, 'back' | 'trail' | 'title'> & { title: string }

/** Frame of a list screen with the tabs of its menu above `toolbar`. A detail screen uses `PageFrame` with `back` and `trail` instead. */
export const ConsolePage: FC<ConsolePageProps> = ({ toolbar, ...props }) => (
    <PageFrame
        {...props}
        toolbar={
            <>
                <ConsoleTabs />
                {toolbar}
            </>
        }
    />
)
