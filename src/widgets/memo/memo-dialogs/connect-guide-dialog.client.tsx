'use client'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { CONNECT_APPS, CONNECT_TOOLS, type ConnectApp, getConnectUrl, TOKENS_HREF, writeSnippet } from '@features/memo/connect-guide/connect-snippet'
import { CopyButton } from '@shared/ui/copy-button'
import { SegmentedControl } from '@shared/ui/segmented-control'

type ConnectGuideDialogProps = { onOpenChange: (isOpen: boolean) => void }

const RIGHTS = ['read', 'write', 'delete'] as const

/** Says how an AI app outside gets to the memos. The token is made elsewhere and never comes here. */
export const ConnectGuideDialog: FC<ConnectGuideDialogProps> = ({ onOpenChange }) => {
    const [app, setApp] = useState<ConnectApp>('claudeCode')

    const t = useTranslations('memo')
    const messages = { success: t('connectGuide.copied'), error: t('connectGuide.copyFailed') }
    const snippet = writeSnippet(app, t('connectGuide.token'))

    const renderCode = (code: string, name: string) => (
        <div className='flex flex-col border border-border bg-muted/30'>
            <pre
                tabIndex={0}
                aria-label={name}
                className='overflow-x-auto px-3 py-2.5 font-mono text-xs leading-5 outline-none focus-visible:ring-1 focus-visible:ring-ring'>
                {code}
            </pre>
            <div className='flex justify-end border-t border-border p-1.5'>
                <CopyButton text={code} label={t('connectGuide.copy')} aria-label={`${name}: ${t('connectGuide.copy')}`} messages={messages} />
            </div>
        </div>
    )

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='connect-guide' className='max-w-xl'>
                <DialogHeader>
                    <DialogTitle>{t('connectGuide.title')}</DialogTitle>
                    <DialogDescription>{t('connectGuide.description')}</DialogDescription>
                </DialogHeader>
                <ol className='flex min-h-0 flex-col gap-6 overflow-y-auto p-4'>
                    <li className='flex flex-col gap-2.5'>
                        <h3 className='text-xs leading-4 font-medium'>{t('connectGuide.makeToken')}</h3>
                        <p className='text-xs leading-relaxed text-muted-foreground'>{t('connectGuide.makeTokenHint')}</p>
                        <dl className='flex flex-col border border-border'>
                            {RIGHTS.map((right) => (
                                <div key={right} className='flex gap-3 border-b border-border px-3 py-2 text-xs leading-5 last:border-b-0'>
                                    <dt className='w-20 shrink-0 font-medium'>{t(`connectGuide.right.${right}`)}</dt>
                                    <dd className='min-w-0 flex-1 text-muted-foreground'>
                                        {t(`connectGuide.rightHint.${right}`)}
                                        <span className='mt-1 block font-mono text-2xs leading-4 wrap-anywhere'>
                                            {CONNECT_TOOLS[right].join(', ')}
                                        </span>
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
            </DialogContent>
        </Dialog>
    )
}
