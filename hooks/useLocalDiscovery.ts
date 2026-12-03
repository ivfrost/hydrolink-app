import { useEffect, useRef } from 'react'
import Zeroconf from 'react-native-zeroconf'

import { useDiscoveryStore } from '@/stores/discoveryStore'

const STALE_MS = 45000
const PRUNE_CHECK_INTERVAL_MS = 10000

/**
 * Browse the local network for controllers. Call once, at the tabs layout.
 *
 * The native zeroconf module holds a single discovery at a time, so a second
 * hook instance (or a repeated scan while one is active) stops or races the
 * first one and devices disappear at random. One scan runs for the life of the
 * app; presence comes from the library's own resolved and remove events, and
 * the prune timer only drops devices that the library no longer knows.
 */
export function useLocalDiscovery() {
	const zeroconfRef = useRef<Zeroconf | null>(null)

	useEffect(() => {
		const zeroconf = new Zeroconf()
		zeroconfRef.current = zeroconf

		zeroconf.on('resolved', (service) => {
			if (service.txt?.device_key) {
				useDiscoveryStore.getState().addDevice({
					host: service.host,
					port: service.port,
					deviceKey: service.txt.device_key,
					lastSeen: Date.now(),
				})
			}
		})

		zeroconf.scan('hydro', 'tcp', 'local.')

		return () => {
			zeroconf.stop()
			zeroconf.removeAllListeners()
			zeroconfRef.current = null
		}
	}, [])

	// Keep devices that are still advertised and drop the ones the library has
	// lost without an event.
	useEffect(() => {
		const interval = setInterval(() => {
			const zeroconf = zeroconfRef.current
			if (!zeroconf) return

			const store = useDiscoveryStore.getState()
			for (const service of Object.values(zeroconf.getServices())) {
				const deviceKey = service.txt?.device_key
				const device = deviceKey ? store.devices.get(deviceKey) : undefined
				if (device) {
					store.addDevice({ ...device, lastSeen: Date.now() })
				}
			}

			const now = Date.now()
			for (const [deviceKey, device] of store.devices.entries()) {
				if (device.lastSeen && now - device.lastSeen > STALE_MS) {
					store.removeDevice(deviceKey)
				}
			}
		}, PRUNE_CHECK_INTERVAL_MS)
		return () => clearInterval(interval)
	}, [])
}
