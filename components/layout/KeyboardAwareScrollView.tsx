import { StyleProp, View, ViewStyle } from 'react-native'
import { KeyboardAwareScrollView as RNKeyboardAwareScrollView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useHeaderHeight } from 'expo-router/build/react-navigation'

import { spacing } from '@/theme'

export interface KeyboardAwareScrollViewProps extends React.ComponentProps<
	typeof RNKeyboardAwareScrollView
> {
	children: React.ReactNode
	extraStyles?: StyleProp<ViewStyle>
	headerTransparent?: boolean
}

export default function KeyboardAwareScrollView({
	children,
	extraStyles,
	headerTransparent = false,
	...props
}: KeyboardAwareScrollViewProps) {
	const insets = useSafeAreaInsets()
	const headerHeight = useHeaderHeight()
	return (
		<View style={{ flex: 1 }}>
			<RNKeyboardAwareScrollView
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={[
					{
						flexGrow: 1,
						marginHorizontal: spacing.xl,
						paddingBottom: spacing.xl + Math.max(90, insets.bottom),
						paddingTop: headerTransparent ? headerHeight + spacing.xxxl : spacing.lg,
						gap: spacing.lg,
						justifyContent: 'center',
					},
					extraStyles,
				]}
				{...props}
			>
				{children}
			</RNKeyboardAwareScrollView>
		</View>
	)
}
