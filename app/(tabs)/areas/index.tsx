import { useCallback } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFocusEffect, useRouter } from 'expo-router'

import AreasTabScreen from '@/components/areas/AreasTabScreen'
import { useLinkAreaSheet } from '@/components/areas/LinkAreaSheetProvider'
import { tanstackKeys } from '@/constants'
import { useMqtt } from '@/context/MqttContext'
import { useNetwork } from '@/context/NetworkContext'
import { useLocalDiscovery } from '@/hooks/useLocalDiscovery'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import { t } from '@/i18n'
import { areasQueryFn } from '@/queries/areas'
import { hydrateAreasFromApi } from '@/queries/deviceState'
import { useAreaStore } from '@/stores/areaStore'

export default function AreaTabScreen() {
	const queryClient = useQueryClient()
	const { colors } = useMaterialTheme()
	const router = useRouter()
	const { open: openLinkArea } = useLinkAreaSheet()
	const { isRefreshing, refresh } = usePullToRefresh()
	const { reconnect: reconnectMqtt, requestStatusSnapshot } = useMqtt()
	const { rescan: rescanLocal } = useLocalDiscovery()

	useFocusEffect(
		useCallback(() => {
			rescanLocal()
			// Refresh the cached presence and snapshots whenever the tab opens.
			void hydrateAreasFromApi()
		}, [rescanLocal]),
	)

	// Query for fetching user's areas
	const {
		data: areas,
		isPending: areasPending,
		error: areaLoadError,
	} = useQuery({
		queryKey: tanstackKeys.AREAS,
		queryFn: areasQueryFn,
		// Keep the linked-devices list in sync with the server without a
		// manual pull-to-refresh while the tab is open.
		refetchInterval: 30_000,
		refetchOnWindowFocus: true,
		refetchOnMount: true,
	})

	const mqttAreas = useAreaStore((state) => state.areas)
	const isAreaOnline = useAreaStore((state) => state.isOnline)
	const { isNetworkConnected, isInternetReachable } = useNetwork()
	const isOffline = !isNetworkConnected || !isInternetReachable
	const canUseRemoteLinking = Boolean(isNetworkConnected && isInternetReachable)
	const canUseLocalDiscovery = Boolean(isNetworkConnected)

	// Handler to refresh areas data on pull-to-refresh
	const onRefresh = () =>
		refresh(async () => {
			await queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
			reconnectMqtt()
			rescanLocal()
		}).catch((error) => {
			console.error('Error refreshing areas:', error)
		})

	// Loading state while areas are being fetched
	if (areasPending) {
		return (
			<View className="flex-1 items-center justify-center gap-3">
				<ActivityIndicator size="large" color={colors.primary} />
				<Text className="text-body-medium text-on-surface-variant">
					{t('areas.loading')}
				</Text>
			</View>
		)
	}

	return (
		<AreasTabScreen
			areas={areas ?? []}
			mqttAreas={mqttAreas}
			isAreaOnline={isAreaOnline}
			isRefreshing={isRefreshing}
			onRefresh={onRefresh}
			onAddPress={openLinkArea}
			onAreaPress={(areaKey) => router.push(`/areas/${areaKey}`)}
			isOffline={isOffline}
			hasServerError={!!areaLoadError}
			canUseRemoteLinking={canUseRemoteLinking}
			canUseLocalDiscovery={canUseLocalDiscovery}
			onDiscoverPress={() => {
				// Hook local discovery here next.
			}}
		/>
	)
}
