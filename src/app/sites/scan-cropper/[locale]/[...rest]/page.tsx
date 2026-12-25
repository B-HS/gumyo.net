import { notFound } from 'next/navigation'

export { generateMetadata } from '@app/sites/scan-cropper/[locale]/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
