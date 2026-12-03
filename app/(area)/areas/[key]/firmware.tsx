import { useEffect, useState } from 'react'
import { Switch, Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'

import Card from '@/components/layout/Card'
import ScrollView from '@/components/layout/ScrollView'
import Button from '@/components/ui/Button'
import LoadingScreen from '@/components/ui/LoadingScreen'
import SectionTitle from '@/components/ui/SectionTitle'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { installOtaFn, setOtaAutoUpdateFn } from '@/mutations/ota'
import { deviceOtaStateQueryFn } from '@/queries/ota'
import { useAreaStore } from '@/stores/areaStore'
import type { OtaPushDevice } from '@/types/ota'
import { showToast } from '@/utils/toast'

export default function DeviceFirmwareScreen() {
	const { key } = useLocalSearchParams() as { key: string }
	const { semantic } = useMaterialTheme()
	const queryClient = useQueryClient()
	const live = useAreaStore((state) => state.areas[key])

	const { data, isLoading, refetch } = useQuery({
		queryKey: tanstackKeys.DEVICE_OTA(key),
		queryFn: () => deviceOtaStateQueryFn(key),
		refetchInterval: 10_000,
	})

	const [autoUpdate, setAutoUpdate] = useState(false)
	useEffect(() => {
		if (data) setAutoUpdate(data.autoUpdate)
	}, [data])

	const install = useMutation({
		mutationFn: () => installOtaFn(key),
		onSuccess: async () => {
			showToast({ title: t('firmware.installRequested'), preset: 'done' })
			await refetch()
		},
		onError: (error: Error) => {
			showToast({ title: error.message, preset: 'error' })
		},
	})

	const toggleAuto = useMutation({
		mutationFn: (enabled: boolean) =>
			setOtaAutoUpdateFn({ deviceKey: key, autoUpdate: enabled }),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: tanstackKeys.DEVICE_OTA(key),
			}),
		onError: (error: Error) => {
			showToast({ title: error.message, preset: 'error' })
		},
	})

	if (isLoading && !data) {
		return <LoadingScreen label={t('firmware.loading')} />
	}

	const current: OtaPushDevice | null | undefined = data?.current
	const liveOta = live?.ota
	const state =
		liveOta?.state && liveOta.state !== 'idle'
			? liveOta.state
			: (current?.state.toLowerCase() ?? 'idle')
	const pct = liveOta?.pct ?? 0
	const reason = liveOta?.reason ?? current?.reason ?? ''
	const canInstall = current?.state === 'PENDING' || current?.state === 'FAILED'

	const stateLabel = () => {
		switch (state) {
			case 'available':
				return t('firmware.stateAvailable')
			case 'downloading':
				return t('firmware.stateDownloading')
			case 'verifying':
				return t('firmware.stateVerifying')
			case 'applied':
				return t('firmware.stateApplied')
			case 'failed':
				return t('firmware.stateFailed')
			case 'pending':
				return t('firmware.statePending')
			case 'install_requested':
				return t('firmware.stateInstallRequested')
			case 'superseded':
				return t('firmware.stateSuperseded')
			case 'skipped':
				return t('firmware.stateSkipped')
			default:
				return t('firmware.stateIdle')
		}
	}

	const reasonLabel = () => {
		switch (reason) {
			case 'download':
				return t('firmware.reasonDownload')
			case 'http status':
				return t('firmware.reasonHttpStatus')
			case 'too large':
				return t('firmware.reasonTooLarge')
			case 'sha mismatch':
				return t('firmware.reasonShaMismatch')
			case 'image invalid':
				return t('firmware.reasonImageInvalid')
			case 'sku mismatch':
				return t('firmware.reasonSkuMismatch')
			case 'rollback':
				return t('firmware.reasonRollback')
			case 'device offline':
				return t('firmware.reasonDeviceOffline')
			default:
				return reason
		}
	}

	return (
		<ScrollView>
			<View>
				<SectionTitle text={t('firmware.sectionTitle')} />
				<Card padded={false}>
					<View className="gap-4 p-4">
						<View className="flex-row items-center justify-between">
							<Text className="text-body-medium text-on-background">
								{t('firmware.running')}
							</Text>
							<Text className="text-body-small text-on-surface-variant">
								{live?.firmware ?? data?.firmware ?? '—'}
							</Text>
						</View>
						<View className="flex-row items-center justify-between">
							<Text className="text-body-medium text-on-background">
								{t('firmware.available')}
							</Text>
							<Text className="text-body-small text-on-surface-variant">
								{current?.targetVersion ?? '—'}
							</Text>
						</View>
						<View className="flex-row items-center justify-between">
							<Text className="text-body-medium text-on-background">
								{t('firmware.state')}
							</Text>
							<Text
								className="text-body-small"
								style={{ color: semantic.textPrimary }}
							>
								{stateLabel()}
							</Text>
						</View>
						{state === 'downloading' || state === 'verifying' ? (
							<View className="mt-2">
								<View
									style={{
										height: 6,
										borderRadius: 3,
										backgroundColor: semantic.surfaceSunken,
									}}
								>
									<View
										style={{
											width: `${pct}%`,
											height: 6,
											borderRadius: 3,
											backgroundColor: semantic.online,
										}}
									/>
								</View>
								<Text className="mt-1 text-label-small text-on-surface-variant">
									{pct}%
								</Text>
							</View>
						) : null}
						{reason ? (
							<View className="flex-row items-center gap-2">
								<MaterialCommunityIcons
									name="alert-circle-outline"
									size={18}
									color={semantic.fault}
								/>
								<Text
									className="text-body-small"
									style={{ color: semantic.fault }}
								>
									{reasonLabel()}
								</Text>
							</View>
						) : null}
					</View>
				</Card>
			</View>

			{canInstall ? (
				<Button
					label={t('firmware.install')}
					icon="download"
					onPress={() => install.mutate()}
					loading={install.isPending}
				/>
			) : null}

			<Card padded={false}>
				<View className="flex-row items-center justify-between p-4">
					<View className="flex-1 pr-4">
						<Text className="text-body-medium text-on-background">
							{t('firmware.autoUpdate')}
						</Text>
						<Text className="text-body-small text-on-surface-variant">
							{t('firmware.autoUpdateHint')}
						</Text>
					</View>
					<Switch
						value={autoUpdate}
						onValueChange={(enabled) => {
							setAutoUpdate(enabled)
							toggleAuto.mutate(enabled)
						}}
					/>
				</View>
			</Card>
		</ScrollView>
	)
}
