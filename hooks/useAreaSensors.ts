import { useMemo } from 'react'

import { useQuery } from '@tanstack/react-query'

import { tanstackKeys } from '@/constants'
import { sensorsQueryFn } from '@/queries/sensors'
import { useAreaStore } from '@/stores/areaStore'
import type { Sensor } from '@/types/sensor'

/**
 * API rows supply names and the last known value. Live MQTT readings override
 * the value for the same node. A node only MQTT knows yet still appears.
 */
export function useAreaSensors(areaKey: string | undefined) {
	const { data: saved } = useQuery({
		queryKey: tanstackKeys.SENSORS(areaKey ?? ''),
		queryFn: () => sensorsQueryFn(areaKey as string),
		enabled: Boolean(areaKey),
	})
	const live = useAreaStore((state) =>
		areaKey ? state.sensors[areaKey] : undefined,
	)

	return useMemo(() => {
		const byNode = new Map<number, Sensor>(
			(saved ?? []).map((sensor) => [sensor.nodeId, sensor]),
		)
		for (const reading of Object.values(live ?? {})) {
			byNode.set(reading.nodeId, {
				...byNode.get(reading.nodeId),
				...reading,
			} as Sensor)
		}
		return Array.from(byNode.values())
	}, [saved, live])
}
