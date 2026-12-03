import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from 'react'

import { fetchAuthSession } from 'aws-amplify/auth'
import { router } from 'expo-router'
import { Hub } from 'aws-amplify/utils'
import { AppState } from 'react-native'

import { areasQueryFn } from '@/queries/areas'
import { hydrateAreasFromApi } from '@/queries/deviceState'
import { sendDeviceCommand } from '@/services/deviceCommands'
import {
	initMqtt,
	endMqtt,
	setMqttConnectionStateHandler,
	setMqttMessageHandler,
} from '@/services/mqtt'
import {
	notifyOtaUpdateIfAvailable,
	requestNotificationPermission,
	setOtaNotificationTapHandler,
} from '@/services/otaNotifications'
import { useAreaStore } from '@/stores/areaStore'
import type { MqttStatus } from '@/types/mqtt'

export interface MqttContextType {
	status: MqttStatus
	isReady: boolean
	reconnect: () => void
	requestStatusSnapshot: () => void
}
const MqttContext = createContext<MqttContextType | undefined>(undefined)

export const MqttProvider: React.FC<{ children: React.ReactNode }> = ({
	children,
}) => {
	const [status, setStatus] = useState<MqttStatus>('DISCONNECTED')
	const [connectAttempt, setConnectAttempt] = useState(0)
	const clearAreas = useAreaStore((state) => state.clearAreas)

	// Function to request a status snapshot from all areas. Kept stable so the
	// connect effect below can depend on it without re-running every render.
	const requestStatusSnapshot = useCallback(() => {
		areasQueryFn()
			.then((areas) =>
				Promise.all(
					areas.map((area) =>
						sendDeviceCommand(area.key, {
							action: 'GetStatus',
							cause: 'Manual',
						}),
					),
				),
			)
			.catch((error) => console.error('[API] status snapshot failed:', error))
	}, [])

	useEffect(() => {
		let disposed = false

		const initializeForAuthenticatedUser = async () => {
			// fetchAuthSession rejects when there is no user. Signed-out screens
			// must stay quiet instead of surfacing an unhandled rejection.
			const session = await fetchAuthSession().catch(() => null)
			if (disposed || !session?.tokens?.idToken) {
				setStatus('DISCONNECTED')
				return
			}

			setStatus('CONNECTING')
			requestNotificationPermission()
			setOtaNotificationTapHandler((deviceKey) =>
				router.push(`/areas/${deviceKey}/firmware`),
			)
			setMqttMessageHandler((topic, rawMessage) => {
				useAreaStore.getState().handleIncomingMqtt(topic, rawMessage)
				notifyOtaUpdateIfAvailable({
					topic,
					rawMessage,
					deviceKey: topic.split('/')[1] ?? '',
				})
			})
			setMqttConnectionStateHandler(setStatus)

			void hydrateAreasFromApi(() => disposed)

			initMqtt()
				.then((connected) => {
					// No linked areas (nothing to subscribe to) or the connection
					// failed: leave the status as set by the service, don't claim
					// CONNECTED and don't ask for a status snapshot.
					if (disposed || !connected) return
					setStatus('CONNECTED')
					// ESP presence is not retained, so a client that subscribes
					// after the device booted never sees the online ping. Ask every
					// device for a fresh snapshot on connect/reconnect so online
					// state and stations populate reliably.
					requestStatusSnapshot()
				})
				.catch((err) => {
					if (!disposed) {
						console.error('Provider initialization failed:', err)
						setStatus('ERROR')
					}
				})
		}

		void initializeForAuthenticatedUser()

		const unsubscribe = Hub.listen('auth', ({ payload }) => {
			if (payload.event === 'signedIn' || payload.event === 'tokenRefresh') {
				void initializeForAuthenticatedUser()
			}
			if (payload.event === 'signedOut') {
				// Tear the client down so its close handler stops scheduling the
				// 2 s reconnect, which would otherwise keep calling the API signed
				// out and throw "IoT credentials are unavailable" on onboarding.
				void endMqtt()
				setStatus('DISCONNECTED')
			}
		})

		// Presence keys expire after 90 s. Refresh the cache when the app returns
		// from the background, or the badge keeps the value from before the pause.
		const appStateSubscription = AppState.addEventListener('change', (next) => {
			if (next === 'active' && !disposed) {
				void hydrateAreasFromApi(() => disposed)
			}
		})

		return () => {
			disposed = true
			unsubscribe()
			appStateSubscription.remove()
			setMqttConnectionStateHandler(null)
			// Close the socket on unmount/remount. Without this, a remount (Fast
			// Refresh, StrictMode, provider re-mount) leaves the old connection open
			// and opens a second one with the same client id; AWS IoT allows one
			// connection per client id, so the app flaps or times out on CONNACK.
			void endMqtt()
			// Clear areas on unmount to avoid stale data
			clearAreas()
		}
	}, [connectAttempt, clearAreas, requestStatusSnapshot])

	// Triggers a full teardown + re-init in the effect above, picking up
	// fresh MQTT credentials (and therefore fresh topic ACL claims)
	const reconnect = () => {
		console.log('Triggering MQTT reconnect to pick up fresh topic claims...')
		setStatus('CONNECTING')
		setConnectAttempt((prev) => prev + 1)
	}

	return (
		<MqttContext.Provider
			value={{
				status,
				isReady: status === 'CONNECTED',
				reconnect,
				requestStatusSnapshot,
			}}
		>
			{children}
		</MqttContext.Provider>
	)
}

export const useMqtt = () => {
	const context = useContext(MqttContext)
	if (!context) {
		throw new Error('useMqtt must be used within an MqttProvider')
	}
	return context
}
