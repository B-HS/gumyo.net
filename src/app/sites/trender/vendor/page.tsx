import { redirect } from 'next/navigation'
import { VENDOR_ORDER } from '@shared/trender/constants/vendor'

const VendorIndexPage = () => redirect(`/vendor/${VENDOR_ORDER[0]}`)

export default VendorIndexPage
