import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, TextInput, TextInputProps, View } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { ensureContrast } from '@/lib/color'

export interface InputProps extends TextInputProps {
	label: string
	labelBackground?: string
	modifier?: 'tall'[]
}

export default function Input({
	label,
	labelBackground,
	modifier,
	style,
	...props
}: InputProps) {
	const { colors, mode } = useMaterialTheme()
	const isTall = modifier?.includes('tall') ?? false
	const [focused, setFocused] = useState(false)

	const labelAnim = useRef(new Animated.Value(props.value ? 1 : 0)).current

	const animate = useCallback(
		(toValue: number) => {
			Animated.timing(labelAnim, {
				toValue,
				duration: 150,
				useNativeDriver: false,
			}).start()
		},
		[labelAnim],
	)

	// Keep the floating label in sync with the value even when the field
	// isn't focused (e.g. when the value is cleared programmatically).
	useEffect(() => {
		if (!focused) {
			animate(props.value ? 1 : 0)
		}
	}, [props.value, focused, animate])

	const handleFocus = (e: any) => {
		setFocused(true)
		animate(1)
		props.onFocus?.(e)
	}

	const handleBlur = (e: any) => {
		setFocused(false)
		if (!props.value) animate(0)
		props.onBlur?.(e)
	}

	const labelTop = labelAnim.interpolate({
		inputRange: [0, 1],
		outputRange: [16, -10],
	})

	const labelSize = labelAnim.interpolate({
		inputRange: [0, 1],
		outputRange: [16, 12],
	})

	const labelColor = focused ? colors.primary : colors.outline

	// Only render the hint/placeholder once the label has floated up, so the
	// two never overlap while the label sits inside the field.
	const showPlaceholder = focused || !!props.value

	return (
		<View className="w-full">
			<View
				style={{
					borderWidth: 1,
					borderColor: focused
						? colors.primary
						: ensureContrast(
								colors.outline,
								labelBackground ?? colors.surface,
								3,
							),
					borderRadius: 4,
					paddingHorizontal: 16,
					height: isTall ? 62 : 56,
					justifyContent: 'center',
				}}
			>
				<Animated.Text
					style={{
						position: 'absolute',
						left: 16,
						top: labelTop,
						fontSize: labelSize,
						letterSpacing: 0.4,
						color: labelColor,
						backgroundColor:
							labelBackground ??
							(mode === 'dark'
								? colors.surfaceContainer
								: colors.surfaceContainerLowest),
						paddingHorizontal: 4,
					}}
				>
					{label}
				</Animated.Text>

				<TextInput
					onFocus={handleFocus}
					onBlur={handleBlur}
					style={[
						{
							// MD3 body-large size/tracking. Font padding is dropped so
							// the glyphs center inside the fixed-height field.
							fontSize: 16,
							letterSpacing: 0.5,
							color: colors.onBackground,
							padding: 0,
							includeFontPadding: false,
							textAlignVertical: 'center',
						},
						style,
					]}
					{...props}
					placeholder={showPlaceholder ? props.placeholder : undefined}
				/>
			</View>
		</View>
	)
}
