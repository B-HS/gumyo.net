import { type FC, Suspense } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import type { ImportResult } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { EamusementImportCounts } from '@features/iidx-rank/eamusement-import-counts/eamusement-import-counts'
import { EamusementUnmatchedList } from '@features/iidx-rank/eamusement-unmatched-list/eamusement-unmatched-list'
import { Link } from '@shared/i18n/navigation'
import { LoadingRegion } from '@shared/ui/loading-region'
import { Section } from '@shared/ui/section'
import { EamusementHandoffChanges } from '@widgets/iidx-rank/eamusement-handoff/eamusement-handoff-changes'

type EamusementHandoffResultProps = {
    result: ImportResult
}

export const EamusementHandoffResult: FC<EamusementHandoffResultProps> = ({ result }) => {
    const t = useTranslations('import')
    const { receivedCount, matchedCount, changedCount, changes, unmatched } = result

    return (
        <>
            <Section title={t('resultTitle')}>
                <EamusementImportCounts size='key' receivedCount={receivedCount} matchedCount={matchedCount} changedCount={changedCount} />
            </Section>
            <Section title={t('changesTitle')}>
                {changes.length === 0 ? (
                    <Typography variant='muted' className='p-3.5'>
                        {t('changesEmpty')}
                    </Typography>
                ) : (
                    <Suspense
                        fallback={
                            <LoadingRegion label={t('changesLoading')}>
                                <Skeleton className='h-64 w-full' />
                            </LoadingRegion>
                        }>
                        <EamusementHandoffChanges changes={changes} />
                    </Suspense>
                )}
                {changedCount > changes.length ? (
                    <Typography variant='muted' className='p-3.5'>
                        {t('changesLimitHint', { total: changedCount, limit: changes.length })}
                    </Typography>
                ) : null}
            </Section>
            <div className='grid max-w-xl min-w-0 gap-4 p-3.5'>
                <EamusementUnmatchedList unmatched={unmatched} />
                <Button asChild variant='outline' size='sm' className='justify-self-start'>
                    <Link href='/table'>{t('openTable')}</Link>
                </Button>
            </div>
        </>
    )
}
