import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
	AreaMqttData,
	ManualOverride,
	Station,
	stationArrSchema,
} from '@/types/area'
import type { Sensor } from '@/types/sensor'
import { normalizeMqttPayload, parseMqttJson } from '@/utils/mqttPayload'

import { useLogStore } from './logStore'

// Status snapshot schema version this build understands. A payload without
// the field is version 1.
const SUPPORTED_STATUS_VERSION = 1

const IS_DEV = process.env.NODE_ENV !== 'production'

function devLog(...args: unknown[]) {
	if (!IS_DEV) return
	console.info('[areaStore]', ...args)
}

// How long the OTA "updating" flag may stay set before it is force-cleared.
// The ESP normally clears it by coming back online after flashing; this
// timeout covers the case where the update fails and the device never
// reconnects (e.g. a boot crash).
const OTA_UPDATE_TIMEOUT_MS = 5 * 60 * 1000

// Per-area timers that auto-clear the OTA updating flag.
const updatingTimers = new Map<string, ReturnType<typeof setTimeout>>()

function clearUpdatingTimer(areaKey: string) {
	const timer = updatingTimers.get(areaKey)
	if (timer) {
		clearTimeout(timer)
		updatingTimers.delete(areaKey)
	}
}

function scheduleUpdatingTimeout(areaKey: string) {
	clearUpdatingTimer(areaKey)
	updatingTimers.set(
		areaKey,
		setTimeout(() => {
			updatingTimers.delete(areaKey)
			useAreaStore.setState((state) => {
				const area = state.areas[areaKey]
				if (!area?.updating) return state
				return {
					areas: {
						...state.areas,
						[areaKey]: { ...area, updating: false },
					},
				}
			})
		}, OTA_UPDATE_TIMEOUT_MS),
	)
}

interface AreaState {
	areas: Record<string, AreaMqttData>
	sensors: Record<string, Record<number, Sensor>>
	clearAreas: () => void
	removeArea: (areaKey: string) => void
	updateStations: (areaKey: string, stations: AreaMqttData['stations']) => void
	setStationField: (
		areaKey: string,
		stationId: number,
		field: 'name' | 'description' | 'imageUrl',
		value: string,
	) => void
	isOnline: (areaKey: string) => boolean
	isUpdating: (areaKey: string) => boolean
	applyPresence: (presence: Record<string, boolean>) => void
	stationDisplayOrder: Record<string, number[]>
	setStationDisplayOrder: (areaKey: string, order: number[]) => void
	getManualOverrideForStation: (
		areaKey: string,
		stationId: number,
	) => ManualOverride | null
	handleIncomingMqtt: (topic: string, rawMessage: string) => void
}

type PersistedAreaState = Pick<AreaState, 'stationDisplayOrder'>

export const useAreaStore = create<AreaState>()(
	persist(
		(set, get) => ({
			areas: {},
			sensors: {},
			stationDisplayOrder: {},
			clearAreas: () => set({ areas: {}, sensors: {} }),
			removeArea: (areaKey) => {
				set((state) => {
					const newAreas = { ...state.areas }
					const newSensors = { ...state.sensors }
					delete newAreas[areaKey]
					delete newSensors[areaKey]
					return { areas: newAreas, sensors: newSensors }
				})
			},
			updateStations: (areaKey, stations) => {
				set((state) => {
					const area = state.areas[areaKey]
					if (!area) return state

					const updatedArea: AreaMqttData = {
						...area,
						stations,
						lastUpdated: new Date().toISOString(),
					}

					return {
						areas: {
							...state.areas,
							[areaKey]: updatedArea,
						},
					}
				})
			},
			setStationField: (areaKey, stationId, field, value) => {
				set((state) => {
					const area = state.areas[areaKey]
					if (!area) return state

					const station = area.stations[stationId]
					if (!station) return state

					const updatedArea: AreaMqttData = {
						...area,
						stations: {
							...area.stations,
							[stationId]: { ...station, [field]: value } as unknown as Station,
						},
					}

					return {
						areas: {
							...state.areas,
							[areaKey]: updatedArea,
						},
					}
				})
			},
			isOnline: (areaKey) => {
				const area: AreaMqttData = get().areas[areaKey]
				return area?.online ?? false
			},
			isUpdating: (areaKey: string) => {
				const area: AreaMqttData = get().areas[areaKey]
				return area?.updating ?? false
			},
			applyPresence: (presence) => {
				set((state) => {
					const areas = { ...state.areas }
					for (const [key, online] of Object.entries(presence)) {
						const prev = areas[key] ?? {
							key,
							stations: {},
							online: false,
							lastUpdated: new Date().toISOString(),
						}
						areas[key] = { ...prev, online }
					}
					return { areas }
				})
			},
			setStationDisplayOrder: (areaKey, order) => {
				// Check if the order is different from the current one to avoid unnecessary state updates
				const currentOrder = get().stationDisplayOrder[areaKey] || []
				if (
					currentOrder.length === order.length &&
					currentOrder.every((id, idx) => id === order[idx])
				) {
					return
				}
				set((state) => ({
					stationDisplayOrder: {
						...state.stationDisplayOrder,
						[areaKey]: order,
					},
				}))
			},
			getManualOverrideForStation: (areaKey, stationId) => {
				const area: AreaMqttData = get().areas[areaKey]
				const station = area?.stations[stationId]
				if (!station || !station.status.manualOverride) return null

				return station.status.manualOverride
			},
			handleIncomingMqtt: (topic, rawMessage) => {
				const parts = topic.split('/')
				if (parts.length < 3) return

				const [_, areaKey, subTopic] = parts

				try {
					const trimmed = normalizeMqttPayload(rawMessage)

					if (subTopic === 'logs') {
						useLogStore.getState().addLog(areaKey, trimmed)

						if (trimmed.includes('type=OTAUpdate')) {
							scheduleUpdatingTimeout(areaKey)
							set((state) => {
								const prev = state.areas[areaKey]
								if (!prev) return state
								return {
									areas: {
										...state.areas,
										[areaKey]: { ...prev, updating: true },
									},
								}
							})
						}
						return
					}

					if (subTopic === 'sensors') {
						const data = JSON.parse(trimmed)
						const nodeId = Number(data.node)
						if (!Number.isFinite(nodeId)) return
						set((state) => ({
							sensors: {
								...state.sensors,
								[areaKey]: {
									...(state.sensors[areaKey] ?? {}),
									[nodeId]: {
										id: 0,
										nodeId,
										moistureMv: data.moisture_mv ?? null,
										moisturePct: data.moisture_pct ?? null,
										batteryMv: data.battery_mv ?? null,
										rssi: data.rssi ?? null,
										snr: data.snr ?? null,
										flags: data.flags ?? null,
										lastReadingAt: new Date(
											(data.ts ?? Date.now() / 1000) * 1000,
										).toISOString(),
									},
								},
							},
						}))
						return
					}

					// Presence and snapshots share the JSON shape, so both topics
					// go through the same branch below.
					if (subTopic !== 'status' && subTopic !== 'presence') return
					set((state) => {
						const prev = state.areas[areaKey] ?? {
							key: areaKey,
							stations: {},
							online: false,
							lastUpdated: null,
						}

						// Case 1: online/offline ping
						if (trimmed === 'online' || trimmed === 'offline') {
							return {
								areas: {
									...state.areas,
									[areaKey]: {
										...prev,
										online: trimmed === 'online',
										lastUpdated: new Date().toISOString(),
										// Clear update flag when device comes back online
										updating: trimmed === 'online' ? false : prev.updating,
									},
								},
							}
						}

						// Case 2: JSON status
						const data = parseMqttJson<Record<string, any>>(trimmed)

						// The ESP announces presence as {"presence":"online"} on the
						// presence topic, and republishes it on every connect.
						if (data?.presence === 'online' || data?.presence === 'offline') {
							return {
								areas: {
									...state.areas,
									[areaKey]: {
										...prev,
										online: data.presence === 'online',
										lastUpdated: new Date().toISOString(),
										updating:
											data.presence === 'online' ? false : prev.updating,
									},
								},
							}
						}

						const firmware =
							typeof data?.firmware === 'string'
								? data.firmware
								: undefined
						const ota = data?.ota as AreaMqttData['ota'] | undefined
						const updating = ota
							? ota.state === 'downloading' ||
								ota.state === 'verifying' ||
								ota.state === 'available'
							: false

						const targetArray =
							data && typeof data === 'object' ? data.stations : null

						// Status messages without a stations array are not snapshots.
						if (!Array.isArray(targetArray)) return state

						const statusVersion =
							typeof data.v === 'number' ? data.v : SUPPORTED_STATUS_VERSION
						if (statusVersion !== SUPPORTED_STATUS_VERSION) {
							console.error(
								`[areaStore] Unsupported status v${statusVersion}, this app supports v${SUPPORTED_STATUS_VERSION}`,
							)
							return state
						}

						const validated = stationArrSchema.safeParse(targetArray)
						if (!validated.success) {
							console.error(
								'[areaStore] Invalid station data:',
								validated.error,
							)
							return state
						}

						const normalizedStations = Object.fromEntries(
							validated.data.map((s) => [s.id, s]),
						)
						const mergedStations = {
							...prev.stations,
							...normalizedStations,
						}

						const boot = typeof data.boot === 'number' ? data.boot : undefined
						const seq = typeof data.seq === 'number' ? data.seq : undefined

						if (prev.boot != null && boot != null) {
							if (boot !== prev.boot) {
								devLog(
									`Device ${areaKey} rebooted: boot ${prev.boot} -> ${boot}`,
								)
							} else if (seq != null && prev.seq != null) {
								if (seq <= prev.seq) {
									devLog(
										`Device ${areaKey} stale snapshot: boot ${boot} seq ${seq} <= ${prev.seq}`,
									)
									return state
								}
								if (seq > prev.seq + 1) {
									devLog(
										`Device ${areaKey} missed ${seq - prev.seq - 1} snapshot(s) on boot ${boot}`,
									)
								}
							}
						}

						return {
							areas: {
								...state.areas,
								[areaKey]: {
									...prev,
									sku: typeof data?.sku === 'string' ? data.sku : prev.sku,
									firmware,
									ota,
									online: true,
									updating,
									boot: boot ?? prev.boot,
									seq: seq ?? prev.seq,
									stations: mergedStations,
									lastUpdated: new Date().toISOString(),
								},
							},
						}
					})
				} catch (error) {
					console.error('[areaStore] Error processing MQTT message:', error)
				}
			},
		}),
		// We persist only the stationDisplayOrder to avoid storing stale MQTT data.
		// We liberate the API and the esp from having to keep track of the station
		// order.
		{
			name: 'area-store',
			storage: createJSONStorage(() => AsyncStorage),
			partialize: (state): PersistedAreaState => ({
				stationDisplayOrder: state.stationDisplayOrder,
			}),
		},
	),
)
