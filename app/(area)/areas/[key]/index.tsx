import { useCallback, useEffect, useMemo } from 'react'
import { Dimensions, RefreshControl, View } from 'react-native'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMachine } from '@xstate/react'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { setStatusBarStyle } from 'expo-status-bar'

import AreaHeader from '@/components/areas/AreaHeader'
import SensorCardItem from '@/components/areas/SensorCardItem'
import StationCardItem from '@/components/areas/StationCardItem'
import Card from '@/components/layout/Card'
import ScrollView from '@/components/layout/ScrollView'
import StatusScreen from '@/components/status/StatusScreen'
import LoadingScreen from '@/components/ui/LoadingScreen'
import SectionTitle from '@/components/ui/SectionTitle'
import { tanstackKeys } from '@/constants'
import { useMqtt } from '@/context/MqttContext'
import { useAreaSensors } from '@/hooks/useAreaSensors'
import { useAreaStations } from '@/hooks/useAreaStations'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { usePullToRefresh } from '@/hooks/usePullToRefresh'
import useStationAction from '@/hooks/useStationAction'
import useStationActionTimeout from '@/hooks/useStationActionTimeout'
import { t } from '@/i18n'
import { currentScreenMachine } from '@/machines/currentScreenMachine'
import { areasQueryFn } from '@/queries/areas'
import { hydrateAreasFromApi } from '@/queries/deviceState'
import { useHeaderStore } from '@/stores/headerStore'
import { Station, StationAction } from '@/types/area'

export default function AreaInfoScreen() {
	const { colors, semantic, mode } = useMaterialTheme()
	const queryClient = useQueryClient()
	const { requestStatusSnapshot } = useMqtt()
	const { isRefreshing, refresh } = usePullToRefresh()
	const { key } = useLocalSearchParams() as { key: string }
	const setAreaHeaderOpacity = useHeaderStore(
		(state) => state.setAreaHeaderOpacity,
	)
	const setAreaHeaderScrollY = useHeaderStore(
		(state) => state.setAreaHeaderScrollY,
	)
	const areaHeaderOpacity = useHeaderStore((state) => state.areaHeaderOpacity)

	// The hero image is 16:9 full-bleed; the header fades in as you scroll past it.
	const heroHeight = (Dimensions.get('window').width * 9) / 16

	const handleScroll = useCallback(
		(event: { nativeEvent: { contentOffset: { y: number } } }) => {
			const y = event.nativeEvent.contentOffset.y
			const opacity = Math.min(1, Math.max(0, y / heroHeight))
			setAreaHeaderOpacity(opacity)
			setAreaHeaderScrollY(y)
		},
		[setAreaHeaderOpacity, setAreaHeaderScrollY, heroHeight],
	)

	const onRefresh = useCallback(
		() =>
			refresh(async () => {
				await queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
				await hydrateAreasFromApi()
				requestStatusSnapshot()
			}).catch((error) => console.error('Area refresh failed:', error)),
		[refresh, queryClient, requestStatusSnapshot],
	)

	const refreshControl = (
		<RefreshControl
			refreshing={isRefreshing}
			onRefresh={onRefresh}
			tintColor={colors.primary}
			colors={[colors.primary]}
		/>
	)

	// Start transparent on every focus. The store is shared, so without this the
	// next area opens with the previous screen's scroll offset and its header
	// paints a background band during the slide-in.
	useFocusEffect(
		useCallback(() => {
			setAreaHeaderOpacity(0)
			setAreaHeaderScrollY(0)
		}, [setAreaHeaderOpacity, setAreaHeaderScrollY]),
	)

	// Reset the header to transparent when the screen unmounts.
	useEffect(() => {
		return () => {
			setAreaHeaderOpacity(0)
			setAreaHeaderScrollY(0)
		}
	}, [setAreaHeaderOpacity, setAreaHeaderScrollY])

	// State machine for managing screen states
	const [currentScreenState, send] = useMachine(
		currentScreenMachine.provide({}),
		{
			input: { queryClient, mqtt: useMqtt() },
		},
	)

	// State machine derived area state
	const { areas: dbAreas } = currentScreenState.context
	// Subscribe to the shared areas cache so this screen reflects server-side
	// changes (e.g. renames saved on the edit screen) while it stays mounted.
	// The machine context is a snapshot and doesn't update on its own.
	const { data: liveAreas } = useQuery({
		queryKey: tanstackKeys.AREAS,
		queryFn: areasQueryFn,
	})
	const dbArea = useMemo(
		() =>
			liveAreas?.find((a) => a.key === key) ??
			dbAreas?.find((a) => a.key === key),
		[liveAreas, dbAreas, key],
	)
	const hasImage = Boolean(dbArea?.imageUrl)

	// The native header option does not reset when this screen pops, so set the
	// status bar here and restore the theme value on blur.
	useFocusEffect(
		useCallback(() => {
			setStatusBarStyle(
				hasImage && areaHeaderOpacity <= 0.6
					? 'light'
					: mode === 'dark'
						? 'light'
						: 'dark',
			)
			return () => setStatusBarStyle(mode === 'dark' ? 'light' : 'dark')
		}, [hasImage, areaHeaderOpacity, mode]),
	)

	// Live relay state merged with the API station labels
	const { allStations, isAreaOnline, isUpdating, mqttAreaData } =
		useAreaStations(key)
	const sensors = useAreaSensors(key)

	const {
		isActionButtonDisabled,
		isStationActionPending,
		initiateStationAction,
	} = useStationAction(
		key,
		send,
		currentScreenState.context.pendingStationActions,
	)

	// Toggle station action (start/stop) based on the button that was pressed.
	const toggleAction = useCallback(
		(stationId: number, action: 'Start' | 'Stop', durationMs: number) => {
			const newAction: StationAction = {
				action,
				cause: 'Manual',
				durationMs,
			}

			initiateStationAction(stationId, newAction)
		},
		[initiateStationAction],
	)
	// Effect to listen for MQTT store updates and clear pending actions in XState
	useEffect(() => {
		if (!allStations) return

		const pendingActions = currentScreenState.context.pendingStationActions

		// Only run if we actually have pending actions waiting to be confirmed
		if (Object.keys(pendingActions).length === 0) return

		allStations.forEach((station) => {
			const pending = pendingActions[station.id]

			// Only dispatch confirmation if this station has a pending action
			if (pending && pending.targetState === station.status.state) {
				send({
					type: 'STATION_STATE_CONFIRMED',
					stationId: station.id,
					state: station.status.state,
				})
			}
		})
	}, [allStations, currentScreenState.context.pendingStationActions, send])

	// Never leave a station action spinning if the device does not confirm.
	useStationActionTimeout(
		currentScreenState.context.pendingStationActions,
		send,
	)

	// API specific data rendering
	const renderApiData = useCallback(() => {
		if (!dbArea) return null

		return (
			<View className="gap-2">
				<AreaHeader
					dbArea={dbArea}
					online={isAreaOnline}
					stationCount={allStations.length}
					updating={isUpdating}
					ota={mqttAreaData?.ota}
				/>
			</View>
		)
	}, [allStations.length, dbArea, isAreaOnline, isUpdating, mqttAreaData?.ota])

	// Station render item (display only, drag to reorder on edit screen)
	const renderStation = useCallback(
		(station: Station) => {
			if (!dbArea) return null
			const isStationLoading = isStationActionPending(station.id)

			return (
				<Card key={station.id} padded={false} overflow="hidden">
					<StationCardItem
						station={station}
						isActionDisabled={isActionButtonDisabled(station.id)}
						isLoading={isStationLoading}
						onActionPress={(action, durationMs) =>
							toggleAction(station.id, action, durationMs)
						}
						isActive={station.status.state === 'Running'}
					/>
				</Card>
			)
		},
		[dbArea, isStationActionPending, isActionButtonDisabled, toggleAction],
	)

	// Loading
	if (currentScreenState.matches('loading')) {
		return <LoadingScreen label={t('areas.loadingArea')} />
	}

	// Failure
	if (currentScreenState.matches('failure')) {
		const error = currentScreenState.context.error
		const isRefreshing = currentScreenState.matches('loading')

		// On MQTT error, show API data as fallback if available
		if (error?.code === 'MQTT_ERROR') {
			return (
				<ScrollView
					extraStyles={{ paddingTop: 0 }}
					refreshControl={refreshControl}
				>
					{renderApiData()}
				</ScrollView>
			)
		}

		// Fallback for any other error
		const areaMissing = error?.code === 'DEVICE_NOT_FOUND'
		return (
			<StatusScreen
				variant="network-error"
				title={
					areaMissing ? t('areas.areaNotFound') : t('areas.somethingWentWrong')
				}
				subtitle={
					areaMissing
						? t('areas.areaNotFoundBody')
						: (error?.message ?? t('ui.tryAgain'))
				}
				hint={t('ui.onlyLocal')}
				onRefresh={() => send({ type: 'RETRY' })}
				isRefreshing={isRefreshing}
			/>
		)
	}

	// Empty
	if (currentScreenState.matches('empty')) {
		return (
			<StatusScreen
				variant="missing-data"
				title={t('areas.noAreasFound')}
				subtitle={t('areas.tryAddingOne')}
				hint={t('ui.onlyLocal')}
				onRefresh={() => send({ type: 'RETRY' })}
				isRefreshing={false}
			/>
		)
	}

	// Waiting on MQTT data, but DB data is available
	if (currentScreenState.matches('requestMqttData')) {
		if (!dbArea?.key) {
			// Shouldn't normally happen (areas came from a prior successful step),
			return <LoadingScreen label={t('areas.loadingArea')} />
		}

		return (
			<ScrollView flexDirection="column">
				<View className="mb-8 gap-8">
					<AreaHeader
						dbArea={dbArea}
						online={isAreaOnline}
						stationCount={allStations.length}
						updating={isUpdating}
						ota={mqttAreaData?.ota}
					/>
				</View>
				<SectionTitle text={t('stations.sectionTitle')} />
				<LoadingScreen label={t('areas.connectingMqtt')} />
			</ScrollView>
		)
	}

	// Ready
	if (currentScreenState.matches('ready')) {
		if (!dbArea?.key) {
			return (
				<StatusScreen
					variant="missing-data"
					title={t('areas.areaNotFound')}
					subtitle={t('areas.areaNotFoundBody')}
					hint={t('ui.onlyLocal')}
					onRefresh={() => send({ type: 'RETRY' })}
					isRefreshing={false}
				/>
			)
		}

		// Area is offline, show API data only
		if (!isAreaOnline) {
			return (
				<ScrollView
					extraStyles={{ paddingTop: 0 }}
					refreshControl={refreshControl}
				>
					<View style={{ gap: 8 }}>{renderApiData()}</View>
				</ScrollView>
			)
		}

		// Normal area UI
		return (
			<ScrollView
				onScroll={handleScroll}
				scrollEventThrottle={16}
				extraStyles={{ paddingTop: 0 }}
				refreshControl={refreshControl}
			>
				{renderApiData()}
				{sensors.length > 0 ? (
					<View>
						<SectionTitle
							text={t('stations.sensorsSection')}
							style={{ marginBottom: 16 }}
						/>
						<View className="gap-4">
							{sensors.map((sensor) => (
								<View key={`sensor-${sensor.nodeId}`}>
									<Card padded={false} overflow="hidden">
										<SensorCardItem sensor={sensor} />
									</Card>
								</View>
							))}
						</View>
					</View>
				) : null}
				<View>
					<SectionTitle
						text={t('stations.sectionTitle')}
						style={{ marginBottom: 16 }}
					/>
					<View className="gap-4">
						{allStations.map((station) => {
							const node = renderStation(station)
							return node ? (
								<View key={`station-${station.id}`}>{node}</View>
							) : null
						})}
					</View>
				</View>
			</ScrollView>
		)
	}
}
