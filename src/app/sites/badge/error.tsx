'use client'

import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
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
                onRetry={retry}
                secondaryAction={
                    <Button asChild variant='ghost' size='sm'>
                        <a href='/'>Go home</a>
                    </Button>
                }
            />
        </SiteMain>
    </>
)

export default ErrorPage
