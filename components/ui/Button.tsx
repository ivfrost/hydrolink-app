import { cloneElement, isValidElement, useState } from 'react'
import {
	ActivityIndicator,
	Pressable,
	StyleProp,
	StyleSheet,
	Text,
	TouchableOpacityProps,
	View,
	ViewStyle,
} from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

const SMALL_BUTTON_SIZE = 38
const FAB_BUTTON_SIZE = 56
const ICON_ONLY_BUTTON_SIZE = 46
const BUTTON_SIZE = 50
const TALL_BUTTON_SIZE = 62
const ICON_SIZE = 22
const ICON_SIZE_TALL = 24
const ICON_SIZE_SM = 14
const SMALL_BUTTON_VERTICAL_PADDING = 8
const SMALL_BUTTON_HORIZONTAL_PADDING = 12
const BUTTON_VERTICAL_PADDING = 12
const BUTTON_LABEL_FONT_SIZE = 16
const BUTTON_LABEL_LINE_HEIGHT = 24
const BUTTON_HORIZONTAL_PADDING = 24
const TALL_BUTTON_VERTICAL_PADDING = 16
const TALL_BUTTON_HORIZONTAL_PADDING = 24

export interface ButtonProps extends TouchableOpacityProps {
	ref?: React.Ref<View>
	label?: string
	variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'confirm'
	modifier?: ('tall' | 'full' | 'fab' | 'iconOnly' | 'small' | 'outlined')[]
	icon?:
		| React.ReactNode
		| keyof typeof MaterialCommunityIcons
		| keyof typeof MaterialIcons
	iconColor?: string
	iconSize?: number
	outlineColor?: string
	outlineWidth?: number
	pressedColor?: string
	loading?: boolean
	disabled?: boolean
	onPress?: () => void
	isSubmenuOpen?: boolean
	iconPosition?: 'left' | 'right'
	extraStyles?: StyleProp<ViewStyle>
	hapticFeedback?: boolean
	allowDisabledPress?: boolean
}

export default function Button({
	ref,
	label,
	variant = 'primary',
	modifier,
	loading = false,
	icon,
	iconColor,
	iconSize,
	outlineColor,
	outlineWidth,
	pressedColor,
	disabled = false,
	iconPosition = 'left',
	extraStyles,
	onPress,
	isSubmenuOpen = false,
	hapticFeedback = true,
	allowDisabledPress = false,
	accessibilityLabel,
	accessibilityHint,
}: ButtonProps) {
	const { colors, semantic } = useMaterialTheme()

	const isTall = modifier?.includes('tall') ?? false
	const isFull = modifier?.includes('full') ?? false
	const isIconOnly = modifier?.includes('iconOnly') ?? false
	const isFab = modifier?.includes('fab') ?? false
	const isSmall = modifier?.includes('small') ?? false
	const isOutlined = modifier?.includes('outlined') ?? false

	const isMuted = disabled || loading
	// The confirm variant is icon-only and defaults to a check icon.
	const effectiveIcon = icon ?? (variant === 'confirm' ? 'check' : undefined)

	const handlePress = () => {
		if (isMuted && !allowDisabledPress) return
		hapticFeedback && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
		onPress?.()
	}

	// --- Color lookups: single source of truth per variant ---
	const bgColorByVariant = {
		primary: {
			base: semantic.buttonPrimary,
			pressed: semantic.buttonPrimaryPressed,
		},
		secondary: {
			base: semantic.buttonSecondary,
			pressed: semantic.buttonSecondaryPressed,
		},
		tertiary: {
			base: 'transparent',
			pressed: semantic.buttonTertiaryPressed,
		},
		destructive: {
			base: semantic.buttonDestructive,
			pressed: semantic.buttonDestructivePressed,
		},
		confirm: {
			base: colors.primary,
			pressed: colors.primary,
		},
	} as const

	const textColorByVariant = {
		primary: semantic.buttonPrimaryText,
		secondary: semantic.buttonSecondaryText,
		tertiary: semantic.textSecondary,
		destructive: semantic.buttonDestructiveText,
		confirm: semantic.buttonPrimaryText,
	} as const

	const [pressed, setPressed] = useState(false)
	const isPressed = pressed && !isMuted
	const bgColor = isMuted
		? variant === 'tertiary'
			? 'transparent'
			: semantic.buttonDisabled
		: isPressed || isSubmenuOpen
			? (pressedColor ?? bgColorByVariant[variant].pressed)
			: bgColorByVariant[variant].base

	const sizeConfig = (() => {
		if (variant === 'confirm') {
			return {
				width: 32,
				height: 32,
				paddingVertical: 0,
				paddingHorizontal: 0,
				iconSize: 16,
			}
		}

		if (isFab) {
			const size = isSmall ? SMALL_BUTTON_SIZE : FAB_BUTTON_SIZE
			return {
				width: size,
				height: size,
				paddingVertical: 0,
				paddingHorizontal: 0,
				iconSize: isSmall ? ICON_SIZE_SM : ICON_SIZE,
			}
		}

		if (isIconOnly) {
			const size = isSmall ? SMALL_BUTTON_SIZE : ICON_ONLY_BUTTON_SIZE
			return {
				width: size,
				height: size,
				paddingVertical: 0,
				paddingHorizontal: 0,
				iconSize: isSmall ? ICON_SIZE_SM : ICON_SIZE,
			}
		}

		if (isSmall) {
			return {
				width: isFull ? ('100%' as const) : ('auto' as const),
				height: SMALL_BUTTON_SIZE,
				paddingVertical: SMALL_BUTTON_VERTICAL_PADDING,
				paddingHorizontal: SMALL_BUTTON_HORIZONTAL_PADDING,
				iconSize: ICON_SIZE,
			}
		}

		if (isTall) {
			return {
				width: isFull ? ('100%' as const) : ('auto' as const),
				height: TALL_BUTTON_SIZE,
				paddingVertical: TALL_BUTTON_VERTICAL_PADDING,
				paddingHorizontal: TALL_BUTTON_HORIZONTAL_PADDING,
				iconSize: ICON_SIZE_TALL,
			}
		}

		return {
			width: isFull ? ('100%' as const) : ('auto' as const),
			height: BUTTON_SIZE,
			paddingVertical: BUTTON_VERTICAL_PADDING,
			paddingHorizontal: BUTTON_HORIZONTAL_PADDING,
			iconSize: ICON_SIZE,
		}
	})()

	const baseStyles = StyleSheet.create({
		button: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: isSmall ? 4 : 8,
			borderRadius:
				variant === 'confirm' ? 16 : isFab ? 16 : isIconOnly ? 12 : 8,
			borderWidth:
				variant === 'tertiary' && isOutlined ? (outlineWidth ?? 1) : 0,
			borderColor:
				variant === 'tertiary' && isOutlined
					? (outlineColor ?? semantic.fieldBorder)
					: 'transparent',
			...(isFab && {
				shadowColor: '#000',
				shadowOffset: { width: 0, height: 2 },
				shadowOpacity: 0.25,
				shadowRadius: 4,
				elevation: 6,
			}),
		},
		text: {
			fontFamily: 'Inter_500Medium',
			fontSize: BUTTON_LABEL_FONT_SIZE,
			lineHeight: BUTTON_LABEL_LINE_HEIGHT,
			letterSpacing: 0.1,
			textAlign: 'center',
			flexShrink: 1,
			color: isMuted
				? semantic.buttonDisabledText
				: textColorByVariant[variant],
		},
	})

	const resolveIcon = () => {
		if (loading) {
			return (
				<ActivityIndicator
					color={
						variant === 'primary' ||
						variant === 'destructive' ||
						variant === 'confirm'
							? semantic.buttonDisabledText
							: semantic.buttonSecondaryText
					}
					size="small"
				/>
			)
		}

		if (typeof effectiveIcon === 'string') {
			const resolvedSize = iconSize || sizeConfig.iconSize
			const resolvedColor = isMuted
				? semantic.buttonDisabledText
				: iconColor || textColorByVariant[variant]

			if (effectiveIcon in MaterialCommunityIcons.glyphMap) {
				return (
					<MaterialCommunityIcons
						name={effectiveIcon as keyof typeof MaterialCommunityIcons.glyphMap}
						size={resolvedSize}
						color={resolvedColor}
					/>
				)
			}

			if (effectiveIcon in MaterialIcons.glyphMap) {
				return (
					<MaterialIcons
						name={effectiveIcon as keyof typeof MaterialIcons.glyphMap}
						size={resolvedSize}
						color={resolvedColor}
					/>
				)
			}
		}

		if (isValidElement(effectiveIcon)) {
			return cloneElement(
				effectiveIcon as React.ReactElement<{ color?: string; size?: number }>,
				{
					size: iconSize || sizeConfig.iconSize,
					...(isMuted ? { color: semantic.buttonDisabledText } : {}),
				},
			)
		}

		return effectiveIcon as React.ReactNode
	}

	return (
		<Pressable
			ref={ref}
			onPress={handlePress}
			onPressIn={() => setPressed(true)}
			onPressOut={() => setPressed(false)}
			disabled={disabled && !allowDisabledPress}
			hitSlop={variant === 'confirm' ? 30 : 20}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel ?? label}
			accessibilityHint={accessibilityHint}
			accessibilityState={{
				disabled: disabled && !allowDisabledPress,
				busy: loading,
			}}
			style={[
				baseStyles.button,
				{
					width: sizeConfig.width,
					minHeight: sizeConfig.height,
					paddingVertical: sizeConfig.paddingVertical,
					paddingHorizontal: sizeConfig.paddingHorizontal,
					transform: [{ scale: isPressed ? 0.97 : 1 }],
					backgroundColor: bgColor,
				},
				extraStyles,
			]}
		>
			{iconPosition === 'left' && effectiveIcon && resolveIcon()}
			{!isIconOnly && !isFab && label && (
				<Text style={baseStyles.text}>{label}</Text>
			)}
			{iconPosition === 'right' && effectiveIcon && resolveIcon()}
		</Pressable>
	)
}
