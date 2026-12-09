import { API_OFFLINE_HINT } from '../../lib/api'
import { cn } from '../../lib/cn'

/**
 * Dev-only note under an error card. Shown when the request never reached the
 * API at all (status 0), where "The API did not respond" gives no cause.
 * Renders nothing in a production build.
 */
export default function ApiOfflineHint({ error, className }) {
  if (!API_OFFLINE_HINT || error?.status !== 0) return null

  return (
    <p
      className={cn(
        'mx-auto mt-2 max-w-sm rounded-xl bg-cream px-3 py-2 text-[11.5px] leading-relaxed text-bark/80',
        className,
      )}
    >
      {API_OFFLINE_HINT}
    </p>
  )
}
