import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { EXTENSION_STORE_URL } from '@shared/iidx-rank/constants/site'
import { ExternalAnchor, type ExternalAnchorProps } from '@shared/ui/external-anchor'

type ExtensionStoreLinkProps = Omit<ExternalAnchorProps, 'href' | 'newTabHint'>

export const ExtensionStoreLink: FC<ExtensionStoreLinkProps> = (props) => {
    const t = useTranslations('extension')

    return <ExternalAnchor {...props} href={EXTENSION_STORE_URL} newTabHint={t('newTabHint')} />
}
