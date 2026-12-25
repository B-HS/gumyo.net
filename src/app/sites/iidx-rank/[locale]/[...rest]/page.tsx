import { notFound } from 'next/navigation'

export { generateMetadata } from '@app/sites/iidx-rank/[locale]/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
