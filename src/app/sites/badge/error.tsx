'use client'

import type { FC } from 'react'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'
import { SiteMain } from '@shared/ui/site-main'
import { BadgeSiteHeader } from '@widgets/badge/site-header/site-header'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <>
        <BadgeSiteHeader />
        <SiteMain>
            <LoadError
                variant='page'
                headingTag='h1'
                title='Something went wrong'
                description='Your badges are kept in this browser.'
                retryLabel='Try again'
                busyLabel='Loading'
                onRetry={retry}
                secondaryAction={<HomeButton label='Go home' variant='outline' linkComponent='a' />}
            />
        </SiteMain>
    </>
)

export default ErrorPage
