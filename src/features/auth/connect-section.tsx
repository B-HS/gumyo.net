import type { FC, PropsWithChildren } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { Section } from '@shared/ui/section'

type ConnectSectionProps = PropsWithChildren<{ title: string; description: string; descriptionRole?: 'alert' }>

/** One step of the page that connects a user of the hub to the account of a site. */
export const ConnectSection: FC<ConnectSectionProps> = ({ title, description, descriptionRole, children }) => (
    <Section title={title}>
        <div className='flex w-full max-w-md flex-col gap-4 p-3.5'>
            <Typography variant='muted' role={descriptionRole}>
                {description}
            </Typography>
            {children}
        </div>
    </Section>
)
