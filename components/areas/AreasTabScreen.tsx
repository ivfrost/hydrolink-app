import { useEffect, useState, type ReactNode } from 'react'
import { Animated, Text, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import AreaCardItem, { UpdatingLabel } from '@/components/areas/AreaCardItem'
import Card from '@/components/layout/Card'
import ScrollView from '@/components/layout/ScrollView'
import StatusScreen from '@/components/status/StatusScreen'
import Button from '@/components/ui/Button'
import CardItem from '@/components/ui/CardItem'
import { groupStations } from '@/data/area'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { useDiscoveryStore } from '@/stores/discoveryStore'
import type { AreaDbData, AreaMqttData } from '@/types/area'

export interface AreasTabScreenProps {
	areas: AreaDbData[]
	mqttAreas: Record<string, AreaMqttData>
	isAreaOnline: (key: string) => boolean
	isRefreshing: boolean
	onRefresh: () => void
	onAddPress: () => void
	onAreaPress: (areaKey: string) => void
	isOffline: boolean
	hasServerError: boolean
	canUseRemoteLinking: boolean
	canUseLocalDiscovery: boolean
	onDiscoverPress?: () => void
}

// Area card that "breathes" while the device is undergoing an OTA firmware update.
function UpdatingAwareCard({
	updating,
	children,
}: {
	updating: boolean
	children: ReactNode
}) {
	const { semantic } = useMaterialTheme()
	const [pulse] = useState(() => new Animated.Value(1))

	useEffect(() => {
		if (!updating) return
		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(pulse, {
					toValue: 0.55,
					duration: 1200,
					useNativeDriver: true,
				}),
				Animated.timing(pulse, {
					toValue: 1,
					duration: 1200,
					useNativeDriver: true,
				}),
			]),
		)
		loop.start()
		return () => loop.stop()
	}, [updating, pulse])

	return (
		<Card
			flexDirection="column"
			elevation={0}
			padded={false}
			overflow="hidden"
			extraStyles={
				updating
					? {
							borderWidth: 1,
							borderStyle: 'solid',
							borderColor: semantic.online,
						}
					: undefined
			}
		>
			<Animated.View style={{ opacity: updating ? pulse : 1 }}>
				{children}
			</Animated.View>
		</Card>
	)
}

export default function AreasTabScreen({
	areas = [],
	mqttAreas = {},
	isAreaOnline,
	isRefreshing,
	onRefresh,
	onAddPress,
	onAreaPress,
	isOffline,
	hasServerError,
	canUseRemoteLinking,
}: AreasTabScreenProps) {
	const { colors, semantic } = useMaterialTheme()
	const serverUnavailable = isOffline || hasServerError
	const canOpenLinkSheet = canUseRemoteLinking && !serverUnavailable
	const rawDiscoveredDevices = useDiscoveryStore((s) => s.devices) as unknown
	const discoveredDevices =
		rawDiscoveredDevices instanceof Map
			? rawDiscoveredDevices
			: new Map(
					Array.isArray(rawDiscoveredDevices)
						? rawDiscoveredDevices
								.filter(
									(device): device is { deviceKey: string } =>
										typeof device === 'object' &&
										device !== null &&
										typeof device.deviceKey === 'string',
								)
								.map((device) => [device.deviceKey, device] as const)
						: [],
				)
	const linkedKeys = new Set(areas.map((a) => a.key))
	const unlinkedLocalDevices = Array.from(discoveredDevices.values()).filter(
		(d) => !linkedKeys.has(d.deviceKey),
	)

	if (areas.length === 0) {
		return (
			<>
				{unlinkedLocalDevices.length > 0 ? (
					<>
						<ScrollView
							tabScreen
							fab={
								<Button
									modifier={['fab']}
									icon="add"
									extraStyles={{
										position: 'absolute',
										right: 0,
										bottom: 0,
									}}
									disabled={!canOpenLinkSheet}
									onPress={canOpenLinkSheet ? onAddPress : undefined}
								/>
							}
						>
							{unlinkedLocalDevices.map((device) => (
								<Card
									key={device.deviceKey}
									flexDirection="column"
									elevation={0}
									padded={false}
									overflow="hidden"
									extraStyles={{
										borderWidth: 1,
										borderStyle: 'dashed',
										borderColor: colors.primary,
										backgroundColor: colors.primaryContainer,
									}}
								>
									<CardItem
										title={device.deviceKey}
										subtitle={
											<Text className="text-body-medium text-on-surface-variant">
												{t('areas.foundOnNetwork')}
											</Text>
										}
										icon="access-point"
										statusColor={semantic.running}
										statusBg={semantic.iconTint}
										onPress={onAddPress}
										rightElement={
											<MaterialCommunityIcons
												name="plus"
												size={22}
												color={semantic.running}
											/>
										}
									/>
								</Card>
							))}
						</ScrollView>
					</>
				) : (
					<StatusScreen
						variant={serverUnavailable ? 'network-error' : 'missing-data'}
						title={
							serverUnavailable
								? isOffline
									? t('areas.offlineTitle')
									: t('areas.serverUnavailableTitle')
								: t('areas.noAreasTitle')
						}
						customContent={
							<Text className="text-center text-body-large text-on-surface-variant">
								{serverUnavailable
									? isOffline
										? t('areas.offlineBody')
										: t('areas.serverUnavailableBody')
									: t('areas.noAreasBody')}
							</Text>
						}
						icon={serverUnavailable ? undefined : 'map-marker-off-outline'}
						buttonLabel={t('areas.linkArea')}
						buttonIcon={
							<MaterialCommunityIcons
								name="link-plus"
								size={22}
								color={semantic.buttonPrimaryText}
							/>
						}
						onButtonPress={canOpenLinkSheet ? onAddPress : undefined}
						onRefresh={onRefresh}
						isRefreshing={isRefreshing}
					/>
				)}
			</>
		)
	}

	return (
		<ScrollView
			tabScreen
			fab={
				<Button
					modifier={['fab']}
					icon="add"
					extraStyles={{
						position: 'absolute',
						right: 0,
						bottom: 0,
					}}
					disabled={!canOpenLinkSheet || serverUnavailable}
					onPress={canOpenLinkSheet ? onAddPress : undefined}
				/>
			}
		>
			{areas.map((area, idx) => {
				const areaData = mqttAreas[area.key]
				let subtitle: ReactNode
				const online = isAreaOnline(area.key)
				const isLocal = discoveredDevices.has(area.key)
				const locationLabel =
					area.locationLabel?.trim() || t('areas.unknownLocation')

				const locationText = (
					<Text className="text-body-medium font-medium text-primary">
						{locationLabel}
					</Text>
				)

				if (!areaData || !online) {
					const isUpdating = mqttAreas[area.key]?.updating ?? false

					subtitle = isUpdating ? (
						<UpdatingLabel />
					) : (
						<View>
							{locationText}
							<Text className="text-body-medium text-on-surface-variant">
								{t('areas.offline')}
							</Text>
						</View>
					)
					return (
						<Card
							key={area.id + idx}
							flexDirection="column"
							elevation={0}
							padded={false}
							overflow="hidden"
						>
							<CardItem
								title={area.friendlyName || area.key || t('ui.unnamedArea')}
								subtitle={subtitle}
								icon={isUpdating ? 'update' : 'map-marker-off'}
								statusColor={
									isUpdating || online ? semantic.online : semantic.offline
								}
								statusBg={
									isUpdating || online ? semantic.onlineBg : semantic.offlineBg
								}
								onPress={() => onAreaPress(area.key)}
								rightElement={
									<View className="flex-row items-center gap-1">
										{isLocal && (
											<Text className="text-body-small text-outline">
												{t('areas.local')}
											</Text>
										)}
										<MaterialIcons
											name="chevron-right"
											size={22}
											color={semantic.textMuted}
										/>
									</View>
								}
							/>
						</Card>
					)
				}

				const isOnline = isAreaOnline(area.key)
				const isUpdating = mqttAreas[area.key]?.updating ?? false
				const allStations = Object.values(areaData.stations || {})
				const { solenoids, fertilizers, sensors } = groupStations(allStations)

				const activeSolenoid = solenoids.find(
					(station) => station.status.state === 'Running',
				)
				const activeFertilizers = fertilizers.filter(
					(station) => station.status.state === 'Running',
				)

				subtitle = (
					<View>
						{locationText}
						<Text className="text-body-medium text-on-surface-variant">
							{allStations.length > 0
								? (allStations.length === 1
										? t('stations.stationCount')
										: t('stations.stationsCount')
									).replace('{value}', String(allStations.length))
								: t('stations.noStations')}
							{sensors.length > 0
								? ` · ${(sensors.length === 1
										? t('stations.sensorCount')
										: t('stations.sensorsCount')
									).replace('{value}', String(sensors.length))}`
								: ''}
						</Text>
					</View>
				)

				return (
					<UpdatingAwareCard key={area.id + idx} updating={isUpdating}>
						<AreaCardItem
							title={area.friendlyName || area.key || t('ui.unnamedArea')}
							subtitle={subtitle}
							online={isOnline}
							updating={isUpdating}
							activeSolenoid={activeSolenoid}
							activeFertilizers={activeFertilizers}
							sensors={sensors}
							local={isLocal}
							onPress={() => onAreaPress(area.key)}
						/>
					</UpdatingAwareCard>
				)
			})}
			{unlinkedLocalDevices.map((device) => (
				<Card
					key={device.deviceKey}
					flexDirection="column"
					elevation={0}
					padded={false}
					overflow="hidden"
					extraStyles={{
						borderWidth: 1,
						borderStyle: 'dashed',
						borderColor: semantic.running,
					}}
				>
					<CardItem
						title={device.deviceKey}
						subtitle={
							<Text className="text-body-medium text-on-surface-variant">
								{t('areas.foundOnNetwork')}
							</Text>
						}
						icon="access-point"
						statusColor={semantic.running}
						statusBg={semantic.iconTint}
						onPress={onAddPress}
						rightElement={
							<MaterialCommunityIcons
								name="plus"
								size={22}
								color={semantic.running}
							/>
						}
					/>
				</Card>
			))}
		</ScrollView>
	)
}
