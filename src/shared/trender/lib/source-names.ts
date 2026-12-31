import { sourceBadges } from '@shared/lib/source-label'
import { VENDOR_LABEL, type Vendor } from '@shared/trender/constants/vendor'

/** Lists the company first and the publisher next. A publisher named like the company is listed once. */
export const getSourceNames = ({ vendor, sourceValue }: { vendor: Vendor | null; sourceValue: string }) => {
    const publisher = sourceBadges(sourceValue).join(' ')
    return vendor === null ? [publisher] : [...new Set([VENDOR_LABEL[vendor], publisher])]
}
