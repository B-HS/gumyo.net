import { GoogleAnalytics, GoogleTagManager } from '@next/third-parties/google'
import type { FC } from 'react'
import { GA_MEASUREMENT_ID, GTM_CONTAINER_ID } from '@shared/blog/constants/site'

type BlogAnalyticsProps = { isEnabled: boolean }

export const BlogAnalytics: FC<BlogAnalyticsProps> = ({ isEnabled }) => {
    if (!isEnabled) return null

    return (
        <>
            <GoogleTagManager gtmId={GTM_CONTAINER_ID} />
            <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />
        </>
    )
}
