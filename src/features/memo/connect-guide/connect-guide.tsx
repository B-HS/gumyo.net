'use client'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { CONNECT_APPS, CONNECT_TOOLS, type ConnectApp, getConnectUrl, TOKENS_HREF, writeSnippet } from '@features/memo/connect-guide/connect-snippet'
import { CopyButton } from '@shared/ui/copy-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

const RIGHTS = ['read', 'write', 'delete'] as const

/** Says how an AI app outside gets to the memos, as a part of the settings without a heading of its own. The token is made elsewhere and never comes here. */
export const ConnectGuide: FC = () => {
    const [app, setApp] = useState<ConnectApp>('claudeCode')

    const t = useTranslations('memo')
    const messages = { success: t('connectGuide.copied'), error: t('connectGuide.copyFailed') }
    const snippet = writeSnippet(app, t('connectGuide.token'))

    const renderCode = (code: string, name: string) => (
        <div className='flex flex-col border border-border bg-muted/30'>
            <ScrollFrame
                orientation='horizontal'
                role='region'
                tabIndex={0}
                aria-label={name}
                viewportClassName='outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <pre className='w-max min-w-full px-3 py-2.5 font-mono text-xs leading-5'>{code}</pre>
            </ScrollFrame>
            <div className='flex justify-end border-t border-border p-1.5'>
                <CopyButton text={code} label={t('connectGuide.copy')} aria-label={`${name}: ${t('connectGuide.copy')}`} messages={messages} />
            </div>
        </div>
    )

    return (
        <div data-slot='connect-guide' className='flex flex-col gap-5'>
            <p className='text-xs leading-relaxed text-muted-foreground'>{t('connectGuide.description')}</p>
            <ol className='flex flex-col gap-6'>
                <li className='flex flex-col gap-2.5'>
                    <h3 className='text-xs leading-4 font-medium'>{t('connectGuide.makeToken')}</h3>
                    <p className='text-xs leading-relaxed text-muted-foreground'>{t('connectGuide.makeTokenHint')}</p>
                    <dl className='flex flex-col border border-border'>
                        {RIGHTS.map((right) => (
                            <div key={right} className='flex gap-3 border-b border-border px-3 py-2 text-xs leading-5 last:border-b-0'>
                                <dt className='w-20 shrink-0 font-medium'>{t(`connectGuide.right.${right}`)}</dt>
                                <dd className='min-w-0 flex-1 text-muted-foreground'>
                                    {t(`connectGuide.rightHint.${right}`)}
                                    <span className='mt-1 block font-mono text-2xs leading-4 wrap-anywhere'>{CONNECT_TOOLS[right].join(', ')}</span>
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <Button asChild variant='outline' size='sm' className='self-start'>
                        <a href={TOKENS_HREF} target='_blank' rel='noreferrer'>
                            <ExternalLink aria-hidden='true' />
                            {t('connectGuide.openTokens')}
                        </a>
                    </Button>
                </li>
                <li className='flex flex-col gap-2.5'>
                    <h3 className='text-xs leading-4 font-medium'>{t('connectGuide.addServer')}</h3>
                    <SegmentedControl
                        aria-label={t('connectGuide.app')}
                        options={CONNECT_APPS.map((value) => ({ value, label: t(`connectGuide.appName.${value}`) }))}
                        value={app}
                        onChange={setApp}
                        isFullWidth
                    />
                    <p className='text-xs leading-relaxed text-muted-foreground'>{t(`connectGuide.appHint.${app}`)}</p>
                    {renderCode(snippet, t(`connectGuide.appName.${app}`))}
                </li>
                <li className='flex flex-col gap-2.5'>
                    <h3 className='text-xs leading-4 font-medium'>{t('connectGuide.address')}</h3>
                    <p className='text-xs leading-relaxed text-muted-foreground'>{t('connectGuide.addressHint')}</p>
                    {renderCode(getConnectUrl(), t('connectGuide.address'))}
                </li>
            </ol>
        </div>
    )
}
