import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, TextInput, TextInputProps, View } from 'react-native'

import InputTrailingButton from '@/components/ui/InputTrailingButton'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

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
	const { colors, semantic } = useMaterialTheme()
	const isTall = modifier?.includes('tall') ?? false
	const [focused, setFocused] = useState(false)
	const [showPassword, setShowPassword] = useState(false)

	const isPassword = props.secureTextEntry === true
	const hasValue = !!props.value
	const trailingButtons = hasValue ? (isPassword ? 2 : 1) : 0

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

	const labelColor = focused ? colors.primary : colors.onSurfaceVariant

	// Only render the hint/placeholder once the label has floated up, so the
	// two never overlap while the label sits inside the field.
	const showPlaceholder = focused || !!props.value

	return (
		// The floated label rises 10 px above the field; reserve that space so it
		// never touches a label or text placed above the input.
		<View className="w-full" style={{ marginTop: 10 }}>
			<View
				style={{
					borderWidth: 1,
					borderColor: focused ? colors.primary : semantic.fieldBorder,
					borderRadius: 4,
					paddingHorizontal: 16,
					minHeight: isTall ? 62 : 56,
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
						backgroundColor: labelBackground ?? colors.background,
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
							paddingRight: trailingButtons * 40,
							includeFontPadding: false,
							textAlignVertical: 'center',
						},
						style,
					]}
					{...props}
					accessibilityLabel={props.accessibilityLabel ?? label}
					placeholder={showPlaceholder ? props.placeholder : undefined}
					secureTextEntry={isPassword ? !showPassword : props.secureTextEntry}
				/>

				{hasValue && (
					<View
						style={{
							position: 'absolute',
							right: 8,
							top: 0,
							bottom: 0,
							flexDirection: 'row',
							alignItems: 'center',
						}}
					>
						{isPassword && (
							<InputTrailingButton
								icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
								label={
									showPassword
										? t('common.hidePassword')
										: t('common.showPassword')
								}
								onPress={() => setShowPassword((prev) => !prev)}
							/>
						)}
						<InputTrailingButton
							icon="close"
							label={t('common.clearInput')}
							onPress={() => props.onChangeText?.('')}
						/>
					</View>
				)}
			</View>
		</View>
	)
}
