import { useState } from 'react'
import {
	Alert,
	Linking,
	Pressable,
	Text,
	TouchableOpacity,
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
import { sendDeviceCommand } from '@/services/deviceCommands'
import { useAreaStore } from '@/stores/areaStore'
import { useHeaderStore } from '@/stores/headerStore'
import { AppError } from '@/types/api'
import { showToast } from '@/utils/toast'

export default function AreaLayout() {
	const { colors, semantic, rippleColor } = useMaterialTheme()
	const { reconnect: reconnectMqtt } = useMqtt()
	const { ipAddress } = useNetwork()
	const [infoKey, setInfoKey] = useState<string | null>(null)
	const queryClient = useQueryClient()
	const isOnline = useAreaStore((state) => state.isOnline)
	const removeArea = useAreaStore((state) => state.removeArea)
	const areaHeaderOpacity = useHeaderStore((state) => state.areaHeaderOpacity)
	const { data: areas } = useQuery({
		queryKey: tanstackKeys.AREAS,
		queryFn: areasQueryFn,
	})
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
						? 'An unknown error occurred while unlinking the area.'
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
			showToast({ title: 'Area unlinked successfully.', preset: 'done' })
		},
	})

	const handleTappedOption = (option: AreaMenuOptionValue, areaKey: string) => {
		switch (option) {
			case 'info':
				setInfoKey(areaKey)
				break
			case 'edit':
				if (!areaKey) return
				router.push(`/areas/edit/${areaKey}`)

				break
			case 'unlink':
				Alert.alert(
					'Unlink Area',
					'Are you sure you want to unlink this area? This will remove it from your account.',
					[
						{
							text: 'Cancel',
							style: 'cancel',
						},
						{
							text: 'Unlink',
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
					'Reboot Area',
					'Are you sure you want to reboot this area?',
					[
						{
							text: 'Cancel',
							style: 'cancel',
						},
						{
							text: 'Reboot',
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
				// home network the device answers at hydrolink.local.
				const onDeviceAp = ipAddress?.startsWith('192.168.4.') ?? false
				void Linking.openURL(
					onDeviceAp ? 'http://192.168.4.1' : 'http://hydrolink.local',
				)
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
						headerTitle: 'Edit Area',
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
						headerTitle: 'OTA Update',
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
						// No image: header is always opaque. With an image it fades in
						// as you scroll past the hero.
						const opacity = hasImage ? areaHeaderOpacity : 0
						const tintDark = hasImage ? opacity > 0.6 : false
						return {
							statusBarStyle:
								hasImage && opacity <= 0.6 ? 'light' : 'dark',
							headerTitle: '',
							headerShown: true,
							headerTransparent: true,
							headerShadowVisible: false,
							headerTintColor: tintDark ? colors.onBackground : '#ffffff',
							headerLeft: tintDark
								? undefined
								: () => (
										<Pressable
											accessibilityRole="button"
											accessibilityLabel="Go back"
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
												backgroundColor: hasImage ? 'rgba(0,0,0,0.03)' : 'transparent',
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
										backgroundColor: colors.background,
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
									options={getAreaMenuOptions(isOnline(key))}
									onClick={(optionValue) =>
										handleTappedOption(optionValue, key)
									}
									iconColor={
										hasImage && !tintDark ? '#ffffff' : colors.onBackground
									}
									triggerBackground={
										hasImage ? 'rgba(0,0,0,0.03)' : 'transparent'
									}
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
