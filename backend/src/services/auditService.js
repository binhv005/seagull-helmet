import { AuditLog } from '../models/AuditLog.js'

export async function recordAuditLog({ req, actor, action, resource, resourceId = '', summary, meta = {} }) {
  try {
    const effectiveActor = actor || req?.admin || { id: null, username: 'system', role: 'system' }
    const ip =
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.ip ||
      req?.socket?.remoteAddress ||
      ''

    await AuditLog.create({
      actorId: effectiveActor.id || null,
      actorUsername: effectiveActor.username || 'system',
      actorRole: effectiveActor.role || 'system',
      action,
      resource,
      resourceId: String(resourceId || ''),
      summary,
      meta,
      ip,
    })
  } catch (err) {
    // Never fail main business operation if audit logging encounters an error
    console.error('[AuditLog Error]', err?.message || err)
  }
}
