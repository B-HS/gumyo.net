import { useId, type FC, type PropsWithChildren, type ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { LoginFeatureList, type LoginFeature } from '@features/auth/login-feature-list'
import { SITE_SPLIT } from '@shared/constants/site-track'
import { SectionBar } from '@shared/ui/section-bar'

export type { LoginFeature }
export type LoginColumnProps = { accountEnd?: ReactNode } & (
    | { featureTitle: string; features: readonly LoginFeature[]; aside?: undefined }
    | { featureTitle?: undefined; features?: undefined; aside: NonNullable<ReactNode> }
)
export type LoginLayoutProps = PropsWithChildren<
    LoginColumnProps & {
        variant: 'social' | 'form'
        eyebrow: string
        accountLabel: string
        title: string
        titleId?: string
        description: string
        className?: string
    }
>

const SPLIT_CLASS = {
    social: cn('md:grid', SITE_SPLIT.MD_RAIL_GRID, SITE_SPLIT.XL_RAIL_CELL_GRID),
    form: cn('xl:grid', SITE_SPLIT.XL_RAIL_CELL_GRID),
} as const satisfies Record<LoginLayoutProps['variant'], string>

/**
 * Two columns under the site header. `aside` fills the second column in place of the feature list.
 * `accountEnd` follows the sign-in area in the first column and brings its own lines and padding. Its last child can use `mt-auto` to sit at the bottom.
 */
export const LoginLayout: FC<LoginLayoutProps> = ({
    variant,
    eyebrow,
    accountLabel,
    title,
    titleId,
    description,
    featureTitle,
    features,
    aside,
    accountEnd,
    className,
    children,
}) => {
    const generatedTitleId = useId()
    const headingId = titleId ?? generatedTitleId

    return (
        <div data-slot='login-layout' className={cn('flex min-h-viewport-body flex-1 flex-col gap-px bg-border', SPLIT_CLASS[variant], className)}>
            <div data-slot='login-account' className='flex min-w-0 flex-col bg-card'>
                <section aria-labelledby={headingId} className='flex min-w-0 flex-col'>
                    <SectionBar eyebrow={eyebrow} title={accountLabel} headingTag='p' />
                    <div className='flex flex-col gap-4 px-3.5 py-5 sm:py-6'>
                        <div className='flex flex-col gap-2'>
                            <Typography variant='display' id={headingId}>
                                {title}
                            </Typography>
                            <Typography variant='body' className='max-w-md leading-5 text-muted-foreground'>
                                {description}
                            </Typography>
                        </div>
                        {children}
                    </div>
                </section>
                {accountEnd}
            </div>
            {aside === undefined ? (
                <LoginFeatureList title={featureTitle} features={features} />
            ) : (
                <div data-slot='login-aside' className='flex min-w-0 flex-1 flex-col bg-card'>
                    {aside}
                </div>
            )}
        </div>
    )
}
