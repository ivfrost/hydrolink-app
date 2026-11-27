import { areasQueryFn } from '@/queries/areas'
import { useAreaStore } from '@/stores/areaStore'
import { AppError } from '@/types/api'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

/** Online flag per device key, read from the API cache. */
export const presenceQueryFn = async (): Promise<Record<string, boolean>> => {
	const data = await apiFetch<Record<string, boolean>>('/me/devices/presence')
	if (data.code != null) {
		throw new AppError(
			isKnownErrorCode(data.code) ? data.code : 'UNKNOWN_ERROR',
			data.message,
		)
	}
	return data.details ?? {}
}

/** Last snapshot stored by the API, or null when the device never published one. */
export const deviceStateQueryFn = async (
	deviceKey: string,
): Promise<Record<string, unknown> | null> => {
	const data = await apiFetch<Record<string, unknown> | null>(
		`/me/devices/${encodeURIComponent(deviceKey)}/state`,
	)
	if (data.code != null) {
		throw new AppError(
			isKnownErrorCode(data.code) ? data.code : 'UNKNOWN_ERROR',
			data.message,
		)
	}
	return data.details ?? null
}

/**
 * Fill the area store from the API cache. Runs at startup, when the app becomes
 * active, and when the areas tab gains focus. A live MQTT snapshot is never
 * replaced by the cache.
 */
export const hydrateAreasFromApi = async (
	isDisposed: () => boolean = () => false,
): Promise<void> => {
	try {
		const areas = await areasQueryFn()
		const [presence, ...states] = await Promise.all([
			presenceQueryFn().catch(() => null),
			...areas.map((area) => deviceStateQueryFn(area.key).catch(() => null)),
		])
		if (isDisposed()) return

		const store = useAreaStore.getState()
		states.forEach((state, index) => {
			if (state == null) return
			const areaKey = areas[index].key
			if (Object.keys(store.areas[areaKey]?.stations ?? {}).length > 0) {
				return
			}
			store.handleIncomingMqtt(
				`hydro/${areaKey}/status`,
				JSON.stringify(state),
			)
		})
		// Presence is applied last: the snapshot branch marks the area online,
		// and only the presence cache knows the real state.
		if (presence) useAreaStore.getState().applyPresence(presence)
	} catch (error) {
		console.warn('[API] cached device state unavailable:', error)
	}
}
