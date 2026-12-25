import { notFound } from 'next/navigation'

export { generateMetadata } from '@app/sites/resume/[lang]/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
