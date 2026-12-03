import {
	ActivityIndicator,
	Modal,
	Pressable,
	ScrollView,
	Text,
	View,
} from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'

import { useNetwork } from '@/context/NetworkContext'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { deviceStateQueryFn } from '@/queries/deviceState'
import { deviceBaseUrl } from '@/utils/deviceBaseUrl'

interface DeviceInfo {
	id?: string
	firmware?: string
	uptime?: string
	reset?: string
	cloud?: boolean
	mac?: string
	heap?: number
	chip?: {
		model?: string
		cores?: number
		revision?: number
	}
	status?: {
		boots?: number
		seq?: number
		sku?: string
		stations?: { role?: string; type?: string }[]
	}
}

interface Snapshot {
	boots?: number
	sku?: string
	ts?: number
	stations?: { role?: string; type?: string }[]
}

const RESET_KEYS: Record<string, string> = {
	'power-on': 'areaInfo.resetPowerOn',
	software: 'areaInfo.resetSoftware',
	panic: 'areaInfo.resetCrash',
	'interrupt watchdog': 'areaInfo.resetInterruptWatchdog',
	'task watchdog': 'areaInfo.resetTaskWatchdog',
	watchdog: 'areaInfo.resetWatchdog',
	'deep sleep': 'areaInfo.resetDeepSleep',
	brownout: 'areaInfo.resetBrownout',
	sdio: 'areaInfo.resetSdio',
	update: 'areaInfo.resetUpdate',
	command: 'areaInfo.resetCommand',
	external: 'areaInfo.resetExternal',
	usb: 'areaInfo.resetUsb',
	jtag: 'areaInfo.resetJtag',
	efuse: 'areaInfo.resetEfuse',
	'power glitch': 'areaInfo.resetPowerGlitch',
	'cpu lockup': 'areaInfo.resetCpuLockup',
	unknown: 'areaInfo.resetUnknown',
}

function Row({ label, value }: { label: string; value: string }) {
	return (
		<View className="flex-row items-center justify-between gap-4 py-2">
			<Text className="text-body-medium text-on-surface-variant">{label}</Text>
			<Text className="shrink text-right text-body-medium text-on-background">
				{value}
			</Text>
		</View>
	)
}

export default function AreaInfoModal({
	visible,
	areaKey,
	onClose,
}: {
	visible: boolean
	areaKey: string | null
	onClose: () => void
}) {
	const { colors, semantic } = useMaterialTheme()
	const { ipAddress } = useNetwork()
	const base = areaKey
		? deviceBaseUrl(areaKey, ipAddress)
		: 'http://192.168.4.1'

	const { data: info, isPending: infoPending } = useQuery<DeviceInfo>({
		queryKey: ['device-info', base],
		queryFn: async () => {
			const response = await fetch(`${base}/api/device`)
			if (!response.ok) throw new Error('device info failed')
			return response.json()
		},
		enabled: visible,
		retry: false,
		staleTime: 30_000,
	})

	const { data: snapshot } = useQuery<Snapshot | null>({
		queryKey: ['device-state', areaKey],
		queryFn: async () =>
			(await deviceStateQueryFn(areaKey!)) as Snapshot | null,
		enabled: visible && !!areaKey,
		retry: false,
	})

	const stations = info?.status?.stations ?? snapshot?.stations ?? []
	const sensors = stations.filter((station) => station.role === 'sensor').length
	const boots = info?.status?.boots ?? snapshot?.boots
	const sku = info?.status?.sku ?? snapshot?.sku
	const revision = info?.chip?.revision
	const chip =
		info?.chip?.model != null && revision != null
			? `${info.chip.model.toUpperCase()} rev ${Math.floor(revision / 100)}.${
					revision % 100
				}, ${info.chip.cores ?? 0} cores`
			: null
	const heap = info?.heap != null ? `${Math.round(info.heap / 1024)} KB` : null
	const lastKnown = !info && Boolean(snapshot)

	return (
		<Modal
			visible={visible}
			transparent
			animationType="fade"
			onRequestClose={onClose}
		>
			<Pressable
				className="flex-1 items-center justify-center p-6"
				style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
				onPress={onClose}
			>
				<Pressable
					className="w-full max-w-md rounded-md3-md p-5"
					style={{ backgroundColor: colors.surfaceContainer }}
					onPress={(event) => event.stopPropagation()}
				>
					<View className="mb-2 flex-row items-center justify-between">
						<Text className="text-title-large font-medium text-on-background">
							{t('areaInfo.title')}
						</Text>
						<Pressable hitSlop={12} onPress={onClose}>
							<MaterialIcons
								name="close"
								size={22}
								color={semantic.textMuted}
							/>
						</Pressable>
					</View>

					{infoPending && !snapshot ? (
						<View className="items-center py-8">
							<ActivityIndicator color={colors.primary} />
						</View>
					) : !info && !snapshot ? (
						<Text className="py-4 text-body-medium text-on-surface-variant">
							{t('areaInfo.unreachable')}
						</Text>
					) : (
						<ScrollView className="max-h-96">
							<Row label={t('areaInfo.device')} value={areaKey ?? '—'} />
							{info?.firmware ? (
								<Row label={t('areaInfo.firmware')} value={info.firmware} />
							) : null}
							{info?.uptime ? (
								<Row label={t('areaInfo.uptime')} value={info.uptime} />
							) : null}
							{boots !== undefined ? (
								<Row label={t('areaInfo.boots')} value={String(boots)} />
							) : null}
							{info?.reset ? (
								<Row
									label={t('areaInfo.lastRestart')}
									value={t(
										(RESET_KEYS[info.reset] ??
											'areaInfo.resetUnknown') as Parameters<typeof t>[0],
									)}
								/>
							) : null}
							{info ? (
								<Row
									label={t('areaInfo.cloud')}
									value={
										info.cloud ? t('areaInfo.connected') : t('areaInfo.offline')
									}
								/>
							) : null}
							<Row
								label={t('areaInfo.stations')}
								value={String(stations.length)}
							/>
							<Row label={t('areaInfo.loraSensors')} value={String(sensors)} />
							{sku ? <Row label={t('areaInfo.sku')} value={sku} /> : null}
							{info?.mac ? (
								<Row label={t('areaInfo.mac')} value={info.mac} />
							) : null}
							{chip ? <Row label={t('areaInfo.chip')} value={chip} /> : null}
							{heap ? <Row label={t('areaInfo.heap')} value={heap} /> : null}
						</ScrollView>
					)}

					{lastKnown ? (
						<Text className="mt-2 text-body-small text-on-surface-variant">
							{t('areaInfo.lastKnown')}
						</Text>
					) : null}
				</Pressable>
			</Pressable>
		</Modal>
	)
}
