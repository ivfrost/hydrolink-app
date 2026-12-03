import { useState } from 'react'
import {
	Alert,
	Linking,
	Pressable,
	Text,
	TouchableOpacity,
	useWindowDimensions,
	View,
} from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { router, Stack } from 'expo-router'

import AreaInfoModal from '@/components/areas/AreaInfoModal'
import Badge from '@/components/ui/Badge'
import DropdownMenu from '@/components/ui/DropdownMenu'
import { tanstackKeys } from '@/constants'
import { useMqtt } from '@/context/MqttContext'
import { useNetwork } from '@/context/NetworkContext'
import { AreaMenuOptionValue, getAreaMenuOptions } from '@/data/area'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { areaUnlinkMutationFn } from '@/mutations/areas'
import { areasQueryFn } from '@/queries/areas'
import { profileQueryFn } from '@/queries/profile'
import { sendDeviceCommand } from '@/services/deviceCommands'
import { useAreaStore } from '@/stores/areaStore'
import { useDiscoveryStore } from '@/stores/discoveryStore'
import { useHeaderStore } from '@/stores/headerStore'
import { AppError } from '@/types/api'
import { deviceBaseUrl } from '@/utils/deviceBaseUrl'
import { showToast } from '@/utils/toast'

/**
 * After an account unlink the device can still be on the same LAN. Probe it so
 * it stays visible as a discovered device and can be linked again without a
 * rescan. A device that does not answer is dropped.
 */
async function keepLocalDeviceVisible(
	areaKey: string,
	ipAddress: string | null,
) {
	const controller = new AbortController()
	const timer = setTimeout(() => controller.abort(), 2500)
	try {
		const base = deviceBaseUrl(areaKey, ipAddress)
		const response = await fetch(`${base}/api/device`, {
			signal: controller.signal,
		})
		if (!response.ok) return
		useDiscoveryStore.getState().addDevice({
			host: base.replace(/^https?:\/\//, ''),
			port: 80,
			deviceKey: areaKey,
			lastSeen: Date.now(),
		})
	} catch {
		// Not reachable on this network: nothing to show.
	} finally {
		clearTimeout(timer)
	}
}

export default function AreaLayout() {
	const { colors, semantic, rippleColor, mode } = useMaterialTheme()
	const { reconnect: reconnectMqtt } = useMqtt()
	const { ipAddress } = useNetwork()
	const [infoKey, setInfoKey] = useState<string | null>(null)
	const queryClient = useQueryClient()
	const isOnline = useAreaStore((state) => state.isOnline)
	const removeArea = useAreaStore((state) => state.removeArea)
	const areaHeaderOpacity = useHeaderStore((state) => state.areaHeaderOpacity)
	const areaHeaderScrollY = useHeaderStore((state) => state.areaHeaderScrollY)
	const { width } = useWindowDimensions()
	const heroHeight = (width * 9) / 16
	const { data: areas } = useQuery({
		queryKey: tanstackKeys.AREAS,
		queryFn: areasQueryFn,
	})
	// Shared cache entry with the areas tab; used to hide developer options.
	const { data: profile } = useQuery({
		queryKey: ['profile'],
		queryFn: profileQueryFn,
	})
	const isAdmin = Boolean(profile?.roles.includes('ADMIN'))
	const { mutate: unlinkArea } = useMutation({
		mutationFn: areaUnlinkMutationFn,
		mutationKey: ['unlinkArea'],
		onError: (error: AppError, areaKey) => {
			if (error.code === 'DEVICE_NOT_FOUND') {
				if (router.canGoBack()) {
					router.back()
				}
				removeArea(areaKey)
				queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
				reconnectMqtt()
			}
			showToast({
				title:
					error.code === 'UNKNOWN_ERROR'
						? t('ui.unlinkError')
						: error.message,
				preset: 'error',
			})
		},
		onSuccess: (_, areaKey) => {
			if (router.canGoBack()) {
				router.back()
			}
			removeArea(areaKey)
			queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
			reconnectMqtt()
			void keepLocalDeviceVisible(areaKey, ipAddress)
			showToast({ title: t('ui.unlinkSuccess'), preset: 'done' })
		},
	})

	const handleTappedOption = (option: AreaMenuOptionValue, areaKey: string) => {
		switch (option) {
			case 'info':
				setInfoKey(areaKey)
				break
			case 'firmware':
				router.push(`/areas/${areaKey}/firmware`)
				break
			case 'edit':
				if (!areaKey) return
				router.push(`/areas/edit/${areaKey}`)

				break
			case 'unlink':
				Alert.alert(
					t('ui.unlinkTitle'),
					t('ui.unlinkBody'),
					[
						{
							text: t('ui.cancel'),
							style: 'cancel',
						},
						{
							text: t('ui.unlinkConfirm'),
							style: 'destructive',
							onPress: () => {
								unlinkArea(areaKey)
							},
						},
					],
				)
				break
			case 'reboot':
				Alert.alert(
					t('ui.rebootTitle'),
					t('ui.rebootBody'),
					[
						{
							text: t('ui.cancel'),
							style: 'cancel',
						},
						{
							text: t('ui.rebootConfirm'),
							style: 'destructive',
							onPress: () => {
								void sendDeviceCommand(areaKey, {
									action: 'Reboot',
									cause: 'Manual',
								})
								// Return to the areas list. The device reports itself
								// offline via the broker's last-will while it reboots,
								// then comes back online once it reconnects.
								if (router.canGoBack()) {
									router.back()
								} else {
									router.dismissTo({ pathname: '/(tabs)/areas' })
								}
							},
						},
					],
				)
				break
			case 'logs':
				router.push(`/areas/${areaKey}/logs`)
				break
			case 'connectivity': {
				// On the device access point the phone gets 192.168.4.x. On the
				// home network the device answers at its own mDNS name.
				void Linking.openURL(deviceBaseUrl(areaKey, ipAddress))
				break
			}
			default:
				break
		}
	}

	return (
		<>
			<Stack
				screenOptions={{
					headerTintColor: colors.onBackground,
					statusBarStyle: mode === 'dark' ? 'light' : 'dark',
				}}
			>
				<Stack.Screen
					name="scan"
					options={{
						headerShown: true,
						headerShadowVisible: false,
						animation: 'slide_from_right',
						headerTitle: t('areas.scanQrCode'),
						contentStyle: {
							backgroundColor: colors.background,
						},
						headerStyle: {
							backgroundColor: colors.background,
						},
					}}
				/>
				<Stack.Screen
					name="areas/edit/[key]"
					options={{
						headerShown: true,
						headerShadowVisible: false,
						animation: 'slide_from_bottom',
						headerTitle: t('ui.editAreaTitle'),
						contentStyle: {
							backgroundColor: colors.background,
						},
						headerStyle: {
							backgroundColor: colors.background,
						},
					}}
				/>

				<Stack.Screen
					name="areas/OTA-update"
					options={{
						headerShown: true,
						headerShadowVisible: false,
						animation: 'slide_from_right',
						headerTitle: t('ui.otaTitle'),
						contentStyle: {
							backgroundColor: colors.background,
						},
						headerStyle: {
							backgroundColor: colors.background,
						},
					}}
				/>

				<Stack.Screen
					name="areas/[key]/firmware"
					options={{
						headerShown: true,
						headerShadowVisible: false,
						animation: 'slide_from_right',
						headerTitle: t('firmware.sectionTitle'),
						contentStyle: {
							backgroundColor: colors.background,
						},
						headerStyle: {
							backgroundColor: colors.background,
						},
					}}
				/>

				<Stack.Screen
					name="areas/[key]"
					options={({ navigation, route }) => {
						const { key } = route.params as { key: string }
						const area = areas?.find((a) => a.key === key)
						const hasImage = Boolean(area?.imageUrl)
						// With a hero image the header fades in over the image height.
						// Without one it turns fully opaque over the first 40 px, so the
						// fallback color stays edge to edge at rest with no fade band.
						const opacity = hasImage
							? areaHeaderOpacity
							: Math.min(1, areaHeaderScrollY / 40)
						const tintDark = hasImage ? opacity > 0.6 : false
						// Over the image the buttons carry a dark chip so they read
						// against any photo. It goes away as soon as the header
						// background starts to appear, on both buttons.
						// The chips fade out as the header background fades in.
						const buttonChip = hasImage
							? `rgba(0,0,0,${(0.3 * Math.max(0, 1 - opacity)).toFixed(3)})`
							: 'transparent'
						return {
							// White icons over the image; once the bar paints its
							// own background, follow the theme.
							statusBarStyle:
								hasImage && opacity <= 0.6
									? 'light'
									: mode === 'dark'
										? 'light'
										: 'dark',
							// The name shows in the bar once the name block has
							// scrolled underneath it (the block overlaps the
							// hero's last 32 px).
							headerTitle:
								areaHeaderScrollY > heroHeight - 32
									? area?.friendlyName || area?.key || ''
									: '',
							headerShown: true,
							headerTransparent: true,
							headerShadowVisible: false,
							headerTintColor: hasImage
								? tintDark
									? colors.onBackground
									: '#ffffff'
								: colors.onBackground,
							headerLeft: () => (
										<Pressable
											accessibilityRole="button"
											accessibilityLabel={t('ui.goBack')}
											hitSlop={12}
											onPress={() => {
												if (router.canGoBack()) {
													router.back()
												} else {
													router.dismissTo({ pathname: '/(tabs)/areas' })
												}
											}}
											android_ripple={{
												color: rippleColor,
												borderless: true,
												radius: 20,
											}}
											style={{
												width: 40,
												height: 40,
												borderRadius: 20,
												alignItems: 'center',
												justifyContent: 'center',
												backgroundColor: buttonChip,
											}}
										>
											<MaterialCommunityIcons
												name="arrow-left"
												size={22}
												color={
													hasImage && !tintDark
														? '#ffffff'
														: colors.onBackground
												}
											/>
										</Pressable>
									),
							headerBackground: () => (
								<View
									style={{
										flex: 1,
										backgroundColor: hasImage
											? colors.background
											: colors.surfaceContainerHigh,
										opacity,
									}}
								/>
							),
							contentStyle: {
								backgroundColor: colors.background,
							},
							presentation: 'modal',
							headerRight: () => (
								<DropdownMenu
									options={getAreaMenuOptions(isOnline(key), isAdmin)}
									onClick={(optionValue) =>
										handleTappedOption(optionValue, key)
									}
									iconColor={
										hasImage && !tintDark ? '#ffffff' : colors.onBackground
									}
									triggerBackground={buttonChip}
								/>
							),
						}
					}}
				/>
				<Stack.Screen
					name="areas/[key]/logs"
					options={({ route }) => ({
						headerShown: true,
						headerTitle: '',
						headerLeft: () => {
							const { key } = route.params as { key: string }

							return (
								<View className="flex-row items-center gap-2">
									<TouchableOpacity
										hitSlop={40}
										onPress={() => {
											if (router.canGoBack()) {
												router.back()
											} else {
												router.dismissTo({ pathname: '/(tabs)/areas' })
											}
										}}
									>
										<MaterialCommunityIcons
											name="arrow-left"
											size={22}
											color={colors.onBackground}
										/>
									</TouchableOpacity>
									<Text className="text-title-medium font-medium text-on-background">
										Logs for {key}
									</Text>
								</View>
							)
						},
						headerShadowVisible: false,
						contentStyle: { backgroundColor: colors.background },
						headerStyle: { backgroundColor: colors.background },
						headerRight: () => {
							const { key } = route.params as { key: string }

							return (
								<Badge
									text={
										isOnline(key) ? t('status.online') : t('status.offline')
									}
									icon="circle"
									iconSize={8}
									color={isOnline(key) ? semantic.online : semantic.offline}
									backgroundColor={
										isOnline(key) ? semantic.onlineBg : semantic.offlineBg
									}
								/>
							)
						},
					})}
				/>
			</Stack>
			<AreaInfoModal
				visible={infoKey !== null}
				areaKey={infoKey}
				onClose={() => setInfoKey(null)}
			/>
		</>
	)
}
