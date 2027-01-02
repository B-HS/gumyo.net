import 'server-only'
import { registerNext } from '@b-tel/client/next'

const hubUrl = URL.parse(process.env.HUB_API_URL ?? '')

export const telemetry = registerNext({
    serviceVersion: process.env.NEXT_DEPLOYMENT_ID || undefined,
    propagateTo: ({ origin }) => origin === hubUrl?.origin,
})
