'use client'

import type { FC } from 'react'
import { HomeLink } from '@features/luck/episode-link/home-link'
import { HomeButton } from '@shared/ui/home-button'
import { LoadError } from '@shared/ui/load-error'
import { LuckHeader } from '@widgets/luck/site-header/site-header'

const TITLE = '결과를 불러오지 못했습니다'

const ErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <>
        <title>{`${TITLE} - 로또 6/45`}</title>
        <LuckHeader />
        <main className='flex flex-1 flex-col'>
            <LoadError
                variant='page'
                headingTag='h1'
                title={TITLE}
                description='잠시 뒤 다시 시도해 주세요.'
                retryLabel='다시 시도'
                busyLabel='불러오는 중'
                onRetry={retry}
                secondaryAction={<HomeButton label='최신 회차로' variant='outline' linkComponent={HomeLink} />}
            />
        </main>
    </>
)

export default ErrorPage
