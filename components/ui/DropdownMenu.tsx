import { useEffect, useRef, useState } from 'react'
import {
	Animated,
	Dimensions,
	Easing,
	LayoutChangeEvent,
	Pressable,
	Text,
	UIManager,
	View,
	findNodeHandle,
} from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Portal } from '@gorhom/portal'

import { AreaMenuOptionValue } from '@/data/area'
import { t } from '@/i18n'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'

const MENU_LABELS: Record<AreaMenuOptionValue, string> = {
	[AreaMenuOptionValue.Info]: 'areas.menuInfo',
	[AreaMenuOptionValue.Firmware]: 'areas.menuFirmware',
	[AreaMenuOptionValue.Edit]: 'areas.menuEdit',
	[AreaMenuOptionValue.Unlink]: 'areas.menuUnlink',
	[AreaMenuOptionValue.Reboot]: 'areas.menuReboot',
	[AreaMenuOptionValue.Connectivity]: 'areas.menuConnectivity',
	[AreaMenuOptionValue.OTAUpdate]: 'areas.menuOta',
	[AreaMenuOptionValue.Logs]: 'areas.menuLogs',
}

export default function DropdownMenu({
	options,
	onClick,
	iconColor,
	triggerBackground,
}: {
	options: AreaMenuOptionValue[]
	onClick: (option: AreaMenuOptionValue) => void
	iconColor?: string
	triggerBackground?: string
}) {
	const [isExpanded, setIsExpanded] = useState(false)
	const [pressedValue, setPressedValue] = useState<AreaMenuOptionValue | null>(
		null,
	)
	const [anchor, setAnchor] = useState<{
		x: number
		y: number
		width: number
		height: number
	} | null>(null)
	const [menuLeft, setMenuLeft] = useState<number | null>(null)
	const [menuTop, setMenuTop] = useState<number | null>(null)
	const [menuWidth, setMenuWidth] = useState<number | null>(null)

	const wrapperRef = useRef<View | null>(null)
	const { colors, rippleColor } = useMaterialTheme()
	const windowWidth = Dimensions.get('window').width
	const windowHeight = Dimensions.get('window').height

	const [opacity] = useState(new Animated.Value(0))

	const lastLayout = useRef<{
		x: number
		y: number
		width: number
		height: number
	} | null>(null)

	const onWrapperLayout = (e: LayoutChangeEvent) => {
		const { x, y, width, height } = e.nativeEvent.layout
		lastLayout.current = { x, y, width, height }
	}

	const clampCoords = (x: number, y: number, w = 160, h = 0) => {
		let left = Math.max(8, Math.min(x, windowWidth - w - 8))
		let top = y
		if (top + h > windowHeight - 8) {
			top = Math.max(8, y - h)
		}
		return { left, top }
	}

	const measureAndOpen = async () => {
		const node = findNodeHandle(wrapperRef.current)

		if (!node) {
			if (lastLayout.current) {
				const rect = lastLayout.current
				const initialTop = Math.min(rect.y + rect.height, windowHeight - 8)
				const initialLeft = Math.max(8, Math.min(rect.x, windowWidth - 8))
				setAnchor(rect)
				setMenuTop(initialTop)
				setMenuLeft(initialLeft)
			}

			setIsExpanded(true)
			opacity.setValue(0)
			requestAnimationFrame(() =>
				Animated.timing(opacity, {
					toValue: 1,
					duration: 180,
					easing: Easing.out(Easing.cubic),
					useNativeDriver: true,
				}).start(),
			)
			return
		}

		UIManager.measureInWindow(
			node,
			(x: number, y: number, width: number, height: number) => {
				const rect = { x, y, width, height }
				setAnchor(rect)

				const estimatedMenuWidth = menuWidth ?? 160
				const initialTop = Math.min(y + height, windowHeight - 8)
				const desiredLeft = x

				const { left, top } = clampCoords(
					desiredLeft,
					initialTop,
					estimatedMenuWidth,
					0,
				)

				setMenuLeft(left)
				setMenuTop(top)

				setIsExpanded(true)
				opacity.setValue(0)
				requestAnimationFrame(() =>
					Animated.timing(opacity, {
						toValue: 1,
						duration: 180,
						easing: Easing.out(Easing.cubic),
						useNativeDriver: true,
					}).start(),
				)
			},
		)
	}

	const openMenu = () => {
		measureAndOpen()
	}

	const closeMenu = () => {
		Animated.timing(opacity, {
			toValue: 0,
			duration: 160,
			easing: Easing.in(Easing.cubic),
			useNativeDriver: true,
		}).start(() => {
			setIsExpanded(false)
			setAnchor(null)
			setMenuLeft(null)
			setMenuTop(null)
			setMenuWidth(null)
			opacity.setValue(0)
		})
	}

	const onMenuLayout = (e: any) => {
		const w = e.nativeEvent.layout.width
		const h = e.nativeEvent.layout.height
		setMenuWidth(w)
		if (!anchor) return

		const desiredLeft = anchor.x + anchor.width - w
		let left = desiredLeft
		if (left < 8) left = 8
		if (left + w > windowWidth - 8) left = Math.max(8, windowWidth - w - 8)
		setMenuLeft(left)

		let top = anchor.y + anchor.height
		if (top + h > windowHeight - 8) {
			top = Math.max(8, anchor.y - h)
		}
		setMenuTop(top)
	}

	useEffect(() => {
		if (!isExpanded || !anchor) return
		const initialTop = Math.min(anchor.y + anchor.height, windowHeight - 8)
		const initialLeft = Math.max(8, Math.min(anchor.x, windowWidth - 8))
		setMenuTop(initialTop)
		setMenuLeft(initialLeft)
	}, [anchor, isExpanded])

	return (
		<View>
			<View
				ref={(r) => {
					wrapperRef.current = r
				}}
				onLayout={onWrapperLayout}
				collapsable={false}
			>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t('ui.moreOptions')}
					onPress={openMenu}
					android_ripple={{ color: rippleColor, borderless: true, radius: 24 }}
					className="h-12 w-12 items-center justify-center rounded-full"
					style={
						triggerBackground
							? { backgroundColor: triggerBackground }
							: undefined
					}
				>
					<MaterialCommunityIcons
						name="dots-vertical"
						size={24}
						color={iconColor ?? colors.onBackground}
					/>
				</Pressable>
			</View>

			{isExpanded && (
				<Portal>
					<Pressable
						style={{
							position: 'absolute',
							top: 0,
							left: 0,
							right: 0,
							bottom: 0,
							zIndex: 1000,
						}}
						onPress={closeMenu}
					>
						{menuLeft != null && menuTop != null ? (
							<Animated.View
								style={{
									position: 'absolute',
									left: menuLeft,
									top: menuTop,
									zIndex: 1001,
									backgroundColor: colors.surfaceContainer,
									borderRadius: 8,
									paddingVertical: 8,
									overflow: 'hidden',
									shadowColor: '#000',
									shadowOffset: { width: 0, height: 2 },
									shadowOpacity: 0.16,
									shadowRadius: 8,
									elevation: 6,
									opacity,
									transform: [
										{
											translateY: opacity.interpolate({
												inputRange: [0, 1],
												outputRange: [-4, 0],
											}),
										},
									],
									alignSelf: 'flex-start',
									flexShrink: 0,
									flexGrow: 0,
									maxWidth: windowWidth - 16,
								}}
								onLayout={onMenuLayout}
							>
								{options.map((value) => (
									<View key={value}>
										<Pressable
											onPress={() => {
												closeMenu()
												onClick(value)
											}}
											onPressIn={() => setPressedValue(value)}
											onPressOut={() => setPressedValue(null)}
											style={{
												backgroundColor:
													pressedValue === value
														? colors.primaryContainer
														: 'transparent',
												paddingHorizontal: 16,
												height: 48,
												justifyContent: 'center',
												alignItems: 'flex-start',
											}}
											hitSlop={8}
										>
											<Text
												style={{
													color: colors.onBackground,
													// MD3 label-large: 14/20, tracking 0.1
													fontSize: 14,
													lineHeight: 20,
													letterSpacing: 0.1,
													fontWeight: '500',
												}}
											>
												{t(MENU_LABELS[value] as Parameters<typeof t>[0])}
											</Text>
										</Pressable>
									</View>
								))}
							</Animated.View>
						) : null}
					</Pressable>
				</Portal>
			)}
		</View>
	)
}
