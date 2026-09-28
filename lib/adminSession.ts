import { createHmac, timingSafeEqual } from 'node:crypto'

export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24

const getSessionSecret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASS || ''

export const createAdminSession = () => {
    const secret = getSessionSecret()
    if (!secret) throw new Error('Admin session secret is not configured')

    const expiresAt = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE
    const signature = createHmac('sha256', secret).update(String(expiresAt)).digest('hex')
    return `${expiresAt}.${signature}`
}

export const isValidAdminSession = (session: string | undefined) => {
    if (!session) return false
    const [expiresAtValue, signature, ...extraParts] = session.split('.')
    const expiresAt = Number(expiresAtValue)
    const secret = getSessionSecret()

    if (!secret || extraParts.length > 0 || !Number.isInteger(expiresAt) || expiresAt <= Date.now() / 1000 || !signature) {
        return false
    }

    const expectedSignature = createHmac('sha256', secret).update(String(expiresAt)).digest()
    const providedSignature = Buffer.from(signature, 'hex')
    return providedSignature.length === expectedSignature.length && timingSafeEqual(providedSignature, expectedSignature)
}