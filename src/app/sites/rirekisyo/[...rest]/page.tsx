import { notFound } from 'next/navigation'

export { metadata } from '@app/sites/rirekisyo/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
