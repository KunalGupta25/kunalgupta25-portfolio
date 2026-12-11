import 'server-only'
import { BEST_TIMES, BOOKING_SLOTS, BOOKING_STATUSES, CALL_TYPE_VALUES, INVOICE_STATUSES, LEAD_STATUSES, WEBHOOK_EVENTS } from '@/lib/site-types'

export type Risk = 'read' | 'write' | 'delete'
export interface Operation {
  id: string
  risk: Risk
  summary: string
  params: string
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  resource: string
}

const op = (id: string, risk: Risk, method: Operation['method'], resource: string, summary: string, params = 'none'): Operation =>
  ({ id, risk, method, resource, summary, params })

export const OPERATIONS: Operation[] = [
  op('leads.list', 'read', 'GET', 'leads', 'All leads, newest first'),
  op('bookings.list', 'read', 'GET', 'bookings', 'All consultation bookings'),
  op('invoices.list', 'read', 'GET', 'invoices', 'All invoices (token = public PDF link /invoice/<token>)'),
  op('blocks.list', 'read', 'GET', 'blocks', 'Availability blocks (days, weekdays or slots you are unavailable)'),
  op('webhooks.list', 'read', 'GET', 'webhooks', 'Configured n8n / webhook automations (secrets are never returned)'),
  op('webhooks.log', 'read', 'GET', 'webhook-log', 'The last 40 webhook deliveries'),
  op('activity.recent', 'read', 'GET', 'activity', 'Recent activity feed'),
  op('settings.get', 'read', 'GET', 'settings', 'Site settings and profile text'),
  op('media.list', 'read', 'GET', 'media', 'Uploaded files (id, name, mime, size, url)'),
  op('content.list', 'read', 'GET', 'content', 'Projects, blog posts, automations or AI Lab experiments', '{kind: "project"|"post"|"automation"|"experiment"}'),

  op('leads.create', 'write', 'POST', 'leads', 'Add a lead', '{name, email?, phone?, whatsapp?, bestTime?, company?, service?, message?, notes?, value?, status?}'),
  op('leads.update', 'write', 'PATCH', 'leads', 'Change a lead (only the fields you send)', '{id, status?, name?, email?, phone?, whatsapp?, bestTime?, company?, service?, message?, notes?, value?}'),
  op('bookings.update', 'write', 'PATCH', 'bookings', 'Confirm, cancel or reschedule a booking', '{id, status?, date?, time?, adminNote?, notes?, name?, email?, phone?, whatsapp?, bestTime?, type?}'),
  op('invoices.create', 'write', 'POST', 'invoices', 'Create an invoice', '{number, client, email?, address?, service?, items?: [{description, qty, rate}], taxRate?, amount? (if no items), notes?, status?, issued?, due?}'),
  op('invoices.update', 'write', 'PATCH', 'invoices', 'Change an invoice or mark it Paid', '{id, status?, number?, client?, email?, address?, service?, items?, taxRate?, amount?, notes?, issued?, due?}'),
  op('blocks.create', 'write', 'POST', 'blocks', 'Block a date or weekday (optionally one slot)', '{date?: "YYYY-MM-DD", weekday?: 0-6, time?, note?}'),
  op('webhooks.save', 'write', 'POST', 'webhooks', 'Create or update a webhook (id updates)', '{id?, name, event, url, secret?, enabled?}'),
  op('webhooks.test', 'write', 'POST', 'webhook-test', 'Send a test event to a webhook', '{id}'),
  op('content.save', 'write', 'POST', 'content', 'Create or edit a project, post, automation or AI Lab experiment (experiment data: {title, tags[], description, href, glyph, gradient, image?}). Projects can also set recruiter: true to appear on the Recruiters page. Projects show either a media gallery (previewMode "media", gallery[]) or an embedded site (previewMode "embed", previewUrl https link).. Read an existing item with content.list first and send it back changed.', '{kind, data, published, sort?, originalSlug?, runUrl?}'),
  op('content.reorder', 'write', 'POST', 'reorder', 'Set the display order of projects, posts, automations or experiments (list every slug in the order you want)', '{kind, slugs: string[]}'),
  op('media.upload', 'write', 'POST', 'media', 'Upload an image, PDF, video or mp3 and get its url to use as an image in projects, posts, automations or experiments. Prefer the upload_media tool for anything bigger than a few KB.', '{name, data?: base64, url?: public https link}'),
  op('automations.run', 'write', 'POST', 'run', 'Trigger an automation run webhook', '{slug}'),
  op('settings.save', 'write', 'POST', 'settings', 'Replace site settings. Always start from settings.get and send the full object back.', '{...whole settings object}'),

  op('leads.delete', 'delete', 'DELETE', 'leads', 'Delete a lead', '{id}'),
  op('bookings.delete', 'delete', 'DELETE', 'bookings', 'Delete a booking', '{id}'),
  op('invoices.delete', 'delete', 'DELETE', 'invoices', 'Delete an invoice', '{id}'),
  op('blocks.delete', 'delete', 'DELETE', 'blocks', 'Remove an availability block', '{id}'),
  op('webhooks.delete', 'delete', 'DELETE', 'webhooks', 'Delete a webhook', '{id}'),
  op('content.delete', 'delete', 'DELETE', 'content', 'Delete a project, post, automation or experiment', '{kind, slug}'),
]

export const deletesEnabled = () => process.env.MCP_ALLOW_DELETE === '1'

export const ENUMS = {
  leadStatus: LEAD_STATUSES, bookingStatus: BOOKING_STATUSES, invoiceStatus: INVOICE_STATUSES,
  bookingSlots: BOOKING_SLOTS, callTypes: CALL_TYPE_VALUES, bestTimes: BEST_TIMES,
  webhookEvents: WEBHOOK_EVENTS.map((e) => e.value), contentKinds: ['project', 'post', 'automation', 'experiment'],
}

export function search(query: string) {
  const words = query.toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean)
  const visible = OPERATIONS.filter((o) => o.risk !== 'delete' || deletesEnabled())
  const scored = visible.map((o) => {
    const hay = `${o.id} ${o.summary} ${o.params}`.toLowerCase()
    return { o, score: words.length ? words.reduce((n, w) => n + (hay.includes(w) ? (o.id.includes(w) ? 3 : 1) : 0), 0) : 1 }
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score)
  return {
    operations: scored.slice(0, 25).map(({ o }) => ({ id: o.id, risk: o.risk, summary: o.summary, params: o.params })),
    values: ENUMS,
    note: 'Call operations from execute with: await api.call(id, args). Dates are YYYY-MM-DD. Booking times are IST slots.',
  }
}

export const brief = () => OPERATIONS.filter((o) => o.risk !== 'delete' || deletesEnabled())
  .map((o) => `${o.id}${o.risk === 'read' ? '' : ' [' + o.risk + ']'}`).join(', ')
