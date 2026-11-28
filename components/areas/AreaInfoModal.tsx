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

interface DeviceInfo {
	id?: string
	firmware?: string
	uptime?: string
	reset?: string
	cloud?: boolean
	status?: {
		boots?: number
		seq?: number
		sku?: string
		stations?: { role?: string; type?: string }[]
	}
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
	onClose,
}: {
	visible: boolean
	onClose: () => void
}) {
	const { colors, semantic } = useMaterialTheme()
	const { ipAddress } = useNetwork()
	const base = ipAddress?.startsWith('192.168.4.')
		? 'http://192.168.4.1'
		: 'http://hydrolink.local'

	const {
		data: info,
		isPending,
		isError,
	} = useQuery<DeviceInfo>({
		queryKey: ['device-info', base],
		queryFn: async () => {
			const response = await fetch(`${base}/api/device`)
			if (!response.ok) throw new Error('device info failed')
			return response.json()
		},
		enabled: visible,
		retry: false,
	})

	const sensors = (info?.status?.stations ?? []).filter(
		(station) => station.role === 'sensor',
	).length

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

					{isPending ? (
						<View className="items-center py-8">
							<ActivityIndicator color={colors.primary} />
						</View>
					) : isError || !info ? (
						<Text className="py-4 text-body-medium text-on-surface-variant">
							{t('areaInfo.unreachable')}
						</Text>
					) : (
						<ScrollView className="max-h-96">
							<Row label={t('areaInfo.device')} value={info.id ?? '—'} />
							<Row
								label={t('areaInfo.firmware')}
								value={info.firmware ?? '—'}
							/>
							<Row label={t('areaInfo.uptime')} value={info.uptime ?? '—'} />
							<Row
								label={t('areaInfo.boots')}
								value={String(info.status?.boots ?? '—')}
							/>
							<Row
								label={t('areaInfo.lastRestart')}
								value={t(
									(RESET_KEYS[info.reset ?? ''] ??
										'areaInfo.resetUnknown') as Parameters<typeof t>[0],
								)}
							/>
							<Row
								label={t('areaInfo.cloud')}
								value={
									info.cloud ? t('areaInfo.connected') : t('areaInfo.offline')
								}
							/>
							<Row
								label={t('areaInfo.stations')}
								value={String(info.status?.stations?.length ?? '—')}
							/>
							<Row label={t('areaInfo.loraSensors')} value={String(sensors)} />
							{info.status?.sku ? (
								<Row label={t('areaInfo.sku')} value={info.status.sku} />
							) : null}
						</ScrollView>
					)}
				</Pressable>
			</Pressable>
		</Modal>
	)
}
