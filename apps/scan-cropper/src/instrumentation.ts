export const register = async () => {
    if (process.env.VERCEL !== '1') {
        return
    }

    const { registerOTel } = await import('@vercel/otel')
    registerOTel({ serviceName: 'photo-scanner' })
}
