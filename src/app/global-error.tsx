'use client'

import { House, RotateCw, TriangleAlert } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import '@app/global-fallback.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { PageNotice } from '@shared/ui/page-notice'
import { SiteDocument } from '@shared/ui/site-document'

const TITLE = '페이지를 불러오지 못했습니다'

const GlobalErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => (
    <SiteDocument lang='ko' bodyClassName='flex min-h-dvh flex-col'>
        <title>{TITLE}</title>
        <SiteProviders theme={DEFAULT_SITE_THEME}>
            <main className='flex flex-1 flex-col'>
                <PageNotice role='alert' media={<TriangleAlert />} title={TITLE} description='잠시 뒤에 다시 시도해 주세요.'>
                    <Button onClick={retry}>
                        <RotateCw aria-hidden='true' />
                        다시 시도
                    </Button>
                    <Button asChild variant='outline'>
                        <a href='/'>
                            <House aria-hidden='true' />
                            홈으로
                        </a>
                    </Button>
                </PageNotice>
            </main>
        </SiteProviders>
    </SiteDocument>
)

export default GlobalErrorPage
