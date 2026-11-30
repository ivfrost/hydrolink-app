import { useMemo } from 'react'

import { useQuery } from '@tanstack/react-query'

import { tanstackKeys } from '@/constants'
import { stationsQueryFn } from '@/queries/stations'
import { Station } from '@/types/area'

import { useAreaMqttData } from './useAreaMqttData'

/**
 * Live relay state from MQTT joined with station labels from the API.
 *
 * The device reports state only. Names, descriptions, and images are API rows,
 * so a station with no saved row keeps the snapshot value, usually empty.
 */
export function useAreaStations(areaKey: string | undefined) {
	const mqtt = useAreaMqttData(areaKey)
	const { data: labels, isFetched } = useQuery({
		queryKey: tanstackKeys.STATIONS(areaKey ?? ''),
		queryFn: () => stationsQueryFn(areaKey as string),
		enabled: Boolean(areaKey),
	})

	const labelsByIdx = useMemo(
		() => new Map((labels ?? []).map((label) => [label.stationIdx, label])),
		[labels],
	)

	const allStations = useMemo(
		() =>
			mqtt.allStations.map((station: Station) => {
				const label = labelsByIdx.get(station.id)
				if (!label) return station
				return {
					...station,
					name: label.name ?? station.name,
					description: label.description ?? station.description,
					imageUrl: label.imageUrl ?? station.imageUrl,
				}
			}),
		[mqtt.allStations, labelsByIdx],
	)

	return { ...mqtt, allStations, stationsLoaded: !areaKey || isFetched }
}
