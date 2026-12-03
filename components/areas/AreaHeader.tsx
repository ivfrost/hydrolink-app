import { useMemo, useState } from 'react'
import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useHeaderHeight } from 'expo-router/build/react-navigation'

import { UpdatingLabel } from '@/components/areas/AreaCardItem'
import AuthenticatedImage from '@/components/ui/AuthenticatedImage'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { AreaDbData, AreaMqttData } from '@/types/area'
import resolveImageUrl from '@/utils/resolveImageUrl'

import Badge from '../ui/Badge'

export interface AreaHeaderProps {
	dbArea: AreaDbData
	online: boolean
	stationCount: number
	updating?: boolean
	ota?: AreaMqttData['ota']
}

export default function AreaHeader({
	dbArea,
	online,
	stationCount,
	updating = false,
	ota,
}: AreaHeaderProps) {
	const { colors, semantic } = useMaterialTheme()
	const { width: windowWidth } = useWindowDimensions()
	const headerHeight = useHeaderHeight()
	// Split the difference: the header is transparent at rest but covers the
	// mock once scrolled, and the name card overlaps its bottom by 32dp.
	const iconOffsetY = (headerHeight - 32) / 4
	const [descriptionExpanded, setDescriptionExpanded] = useState(false)
	const [descriptionNeedsToggle, setDescriptionNeedsToggle] = useState(false)
	const imageUri = useMemo(
		() => resolveImageUrl(dbArea.imageUrl),
		[dbArea.imageUrl],
	)
	const statusColor = updating || online ? semantic.online : semantic.fault
	const statusBg = updating || online ? semantic.onlineBg : semantic.faultBg

	// Name + location/status block. Shown next to the icon when no image is
	// set (profile-header style), or below the hero image when one exists.
	const renderNameBlock = () => (
		<View className="shrink gap-1">
			<View className="w-full flex-row items-start justify-between gap-3">
				<Text
					numberOfLines={1}
					className="shrink text-headline-medium font-medium text-on-background"
				>
					{dbArea.friendlyName || dbArea.key || t('ui.unnamedArea')}
				</Text>
				<Badge
					text={online ? t('status.online') : t('status.offline')}
					icon="circle"
					iconSize={8}
					color={semantic.textSecondary}
					iconColor={statusColor}
					backgroundColor={colors.surfaceContainer}
				/>
			</View>

			{updating ? (
				<View className="mt-2">
					<UpdatingLabel ota={ota} />
				</View>
			) : (
				<View className="gap-2">
					<View className="mt-1 flex-row items-center gap-1">
						<Text className="text-body-medium text-on-surface-variant">
							{dbArea.locationLabel || t('areas.unknownLocation')}
						</Text>
						<Text className="text-body-medium text-on-surface-variant">
							·{' '}
							{stationCount > 0
								? (stationCount === 1
										? t('stations.stationCount')
										: t('stations.stationsCount')
									).replace('{value}', String(stationCount))
								: t('stations.noStations')}
						</Text>
					</View>
					{dbArea.description?.trim() && (
						<View
							className="mt-2 flex-row items-start gap-2 rounded-md3-sm px-3 py-2"
							style={{ backgroundColor: semantic.surfaceRaised }}
						>
							<MaterialCommunityIcons
								name="note-text-outline"
								size={16}
								color={semantic.textMuted}
								style={{ marginTop: 4 }}
							/>
							<View className="flex-1">
								<Text
									numberOfLines={
										descriptionExpanded
											? undefined
											: descriptionNeedsToggle
												? 3
												: undefined
									}
									onTextLayout={(e) => {
										if (e.nativeEvent.lines.length > 3) {
											setDescriptionNeedsToggle(true)
										}
									}}
									className="shrink text-body-medium text-on-surface-variant"
								>
									{dbArea.description}
								</Text>
								{descriptionNeedsToggle && (
									<Pressable
										hitSlop={8}
										onPress={() => setDescriptionExpanded((prev) => !prev)}
										className="mt-1 self-start"
									>
										<Text className="text-body-small font-medium text-primary">
											{descriptionExpanded
												? t('ui.showLess')
												: t('ui.readMore')}
										</Text>
									</Pressable>
								)}
							</View>
						</View>
					)}
				</View>
			)}
		</View>
	)

	return (
		<View className="gap-4">
			{imageUri ? (
				<>
					{/* Full-bleed hero image — extends behind the transparent header. */}
					<View
						style={{
							alignSelf: 'flex-start',
							width: windowWidth,
							marginLeft: -16,
							aspectRatio: 16 / 9,
							backgroundColor: semantic.surfaceSunken,
						}}
					>
						<AuthenticatedImage
							uri={imageUri}
							cachePolicy="memory-disk"
							contentFit="cover"
							style={StyleSheet.absoluteFill}
							onError={(e) =>
								console.log('Failed to load image from URI:', imageUri, e)
							}
						/>
						{/* Scrim: dark at top so the header text stays readable. */}
						<LinearGradient
							colors={['rgba(0,0,0,0.55)', 'transparent']}
							locations={[0, 0.55]}
							style={{
								position: 'absolute',
								top: 0,
								left: 0,
								right: 0,
								bottom: 0,
							}}
						/>
					</View>
					{/* Name block overlaps the image with rounded top corners. */}
					<View
						className="-mx-4 -mt-8 rounded-t-md3-lg bg-background px-4 pb-4 pt-6"
						style={{ width: windowWidth, marginLeft: -16 }}
					>
						{renderNameBlock()}
					</View>
				</>
			) : (
				/* No image: same layout as the hero, media slot shows the icon. */
				<>
					<View
						style={{
							alignSelf: 'flex-start',
							width: windowWidth,
							marginLeft: -16,
							aspectRatio: 16 / 9,
							backgroundColor: colors.surfaceContainerHigh,
						}}
					>
						<View
							style={{
								position: 'absolute',
								top: 0,
								left: 0,
								right: 0,
								bottom: 0,
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							<MaterialCommunityIcons
								name="map-marker-outline"
								size={56}
								color={semantic.textMuted}
								style={{ transform: [{ translateY: iconOffsetY }] }}
							/>
						</View>
					</View>
					<View className="-mx-4 -mt-8 rounded-t-md3-lg bg-background px-4 pb-4 pt-6">
						{renderNameBlock()}
					</View>
				</>
			)}
		</View>
	)
}
