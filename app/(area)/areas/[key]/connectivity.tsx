import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import * as Burnt from 'burnt'
import { useLocalSearchParams } from 'expo-router'

import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { Picker } from '@/components/ui/Picker'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { t } from '@/i18n'

// The ESP exposes its configuration API on the AP (captive portal) address.
const ESP_BASE_URL = 'http://192.168.4.1'

interface EspNetwork {
	ssid: string
	rssi: number
	frequency: string
	secure: string
}

interface EspNetworkStatus {
	ssid: string
	connected: boolean
}

const networkIcon = (
	secure: string,
): keyof typeof MaterialCommunityIcons.glyphMap =>
	secure === 'secure' ? 'lock' : 'lock-open-variant'

async function fetchEspJson<T>(
	path: string,
	init?: RequestInit,
	timeoutMs = 5000,
): Promise<T> {
	const controller = new AbortController()
	const timer = setTimeout(() => controller.abort(), timeoutMs)
	try {
		const res = await fetch(`${ESP_BASE_URL}${path}`, {
			...init,
			signal: controller.signal,
		})
		if (!res.ok) throw new Error(`ESP responded with HTTP ${res.status}`)
		// Read the body once — a fetch Response body is single-use, so reading it
		// with `text()` and then again with `json()` would always throw.
		const text = await res.text()
		console.log('ESP response', text)
		return JSON.parse(text) as T
	} finally {
		clearTimeout(timer)
	}
}

export default function Connectivity() {
	const { colors, semantic } = useMaterialTheme()
	const { key } = useLocalSearchParams() as { key: string }

	const [reachable, setReachable] = useState<boolean | null>(null)
	const [currentNetwork, setCurrentNetwork] = useState<EspNetworkStatus | null>(
		null,
	)
	const { isRefreshing, refresh } = usePullToRefresh()
	const [networks, setNetworks] = useState<EspNetwork[]>([])
	const [scanning, setScanning] = useState(false)
	const [selectedSsid, setSelectedSsid] = useState('')
	const [password, setPassword] = useState('')
	const [saving, setSaving] = useState(false)

	const selectedSsidSecure =
		networks.find((n) => n.ssid === selectedSsid)?.secure === 'secure'

	const refreshStatus = useCallback(
		() =>
			refresh(async () => {
				const status = await fetchEspJson<EspNetworkStatus>('/api/network')
				setCurrentNetwork(status)
				setReachable(true)
			}).catch(() => {
				setReachable(false)
			}),
		[refresh],
	)

	useEffect(() => {
		refreshStatus()
	}, [refreshStatus])

	const handleScan = useCallback(async () => {
		setScanning(true)
		try {
			// GET /api/networks returns 202 {"status": "..."} while the scan is
			// running and a bare JSON array of networks once it finishes, so poll
			// a few times before giving up.
			let list: EspNetwork[] = []
			for (let attempt = 0; attempt < 4; attempt++) {
				const res = await fetch(`${ESP_BASE_URL}/api/networks`)
				if (!res.ok) throw new Error(`ESP responded with HTTP ${res.status}`)
				const payload: unknown = await res.json()
				if (Array.isArray(payload)) {
					list = payload as EspNetwork[]
					break
				}
				await new Promise((resolve) => setTimeout(resolve, 4000))
			}
			setNetworks(list)
			setSelectedSsid('')
			setPassword('')
			if (list.length === 0) {
				Burnt.toast({ title: 'No networks found', preset: 'done' })
			} else {
				Burnt.toast({
					title: `${list.length} network${list.length === 1 ? '' : 's'} found`,
					preset: 'done',
				})
			}
		} catch {
			Burnt.toast({
				title: 'Could not reach the device. Connect to its network first.',
				preset: 'error',
			})
		} finally {
			setScanning(false)
		}
	}, [setScanning, setNetworks, setSelectedSsid, setPassword])

	const handleConnect = useCallback(async () => {
		if (!selectedSsid) {
			Burnt.toast({ title: 'Select a network first', preset: 'error' })
			return
		}
		setSaving(true)
		try {
			await fetchEspJson('/api/network', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ ssid: selectedSsid, password }),
			})
			Burnt.toast({ title: `Connecting to ${selectedSsid}...`, preset: 'done' })
			// Give the ESP a moment to apply and reconnect, then refresh.
			setTimeout(refreshStatus, 5000)
		} catch {
			Burnt.toast({ title: 'Failed to save the network', preset: 'error' })
		} finally {
			setSaving(false)
		}
	}, [selectedSsid, password, refreshStatus, setSaving])

	const pickerOptions = [
		{ label: 'Select a network', value: '' },
		...networks
			.filter((n) => n.ssid !== currentNetwork?.ssid)
			.map((n) => ({
				label: `${n.ssid}  ${n.rssi} dBm`,
				value: n.ssid,
				icon: networkIcon(n.secure),
				iconColor:
					n.secure === 'secure' ? colors.primary : colors.onSurfaceVariant,
			})),
	]

	const statusColor = reachable
		? semantic.online
		: reachable === null
			? semantic.textMuted
			: semantic.fault

	return (
		<KeyboardAwareScrollView>
			<View className="gap-3">
				<View
					className="mt-2 items-start gap-2 rounded-md3-sm px-3 py-2"
					style={{ backgroundColor: semantic.surfaceRaised }}
				>
					<View className="flex-row items-center gap-2">
						<MaterialCommunityIcons name="wifi" size={20} color={statusColor} />
						<Text className="text-body-large font-medium text-on-background">
							{reachable === null
								? 'Checking device…'
								: reachable
									? 'Device reachable'
									: 'Device not reachable'}
						</Text>
					</View>

					{reachable && (
						<Text className="mt-2 text-body-medium text-on-surface-variant">
							{currentNetwork?.ssid
								? `Currently connected to ${currentNetwork.ssid}${
										currentNetwork.connected ? '' : ' (not connected)'
									}`
								: 'No network configured'}
						</Text>
					)}
					{!reachable && (
						<Text className="mt-2 text-body-medium text-on-surface-variant">
							Connect to the <Text style={{ fontWeight: '500' }}>{key}</Text>{' '}
							network first, then refresh the status.
						</Text>
					)}

					<Button
						label={t('areas.refreshStatus')}
						variant="secondary"
						modifier={['full']}
						icon="refresh"
						loading={isRefreshing}
						onPress={refreshStatus}
						extraStyles={{ marginTop: 12 }}
					/>
				</View>

				<Button
					label={scanning ? 'Scanning…' : 'Scan for networks'}
					modifier={['full', 'tall']}
					icon="wifi-scan"
					loading={scanning}
					disabled={scanning || !reachable}
					onPress={handleScan}
				/>

				{networks.length > 0 && (
					<Picker
						label={t('areas.network')}
						options={pickerOptions}
						selectedValue={selectedSsid}
						onValueChange={setSelectedSsid}
						modifier={['outlined', 'full']}
					/>
				)}

				{selectedSsid && selectedSsidSecure ? (
					<Input
						label={t('auth.password')}
						value={password}
						onChangeText={setPassword}
						secureTextEntry
						autoCapitalize="none"
						autoCorrect={false}
						labelBackground={colors.surface}
						placeholder="Enter the Wi-Fi password"
						placeholderTextColor={colors.outline}
					/>
				) : null}
				{selectedSsid && (!selectedSsidSecure || password.length > 0) ? (
					<Button
						label={t('areas.connectDeviceToNetwork')}
						modifier={['full', 'tall']}
						icon="lan-connect"
						loading={saving}
						disabled={saving || !selectedSsid || !reachable}
						onPress={handleConnect}
					/>
				) : null}
			</View>
		</KeyboardAwareScrollView>
	)
}
