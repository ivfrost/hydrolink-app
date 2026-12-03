import React from 'react'
import {
	ScrollView as RNScrollView,
	ScrollViewProps as RNScrollViewProps,
	RefreshControlProps,
	StyleProp,
	View,
	ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useHeaderHeight } from 'expo-router/build/react-navigation'

import { spacing } from '@/theme'

export interface ScrollViewProps extends RNScrollViewProps {
	refreshControl?: React.ReactElement<RefreshControlProps>
	extraStyles?: StyleProp<ViewStyle>
	headerTransparent?: boolean
	children: React.ReactNode
	flexDirection?: 'column' | 'row'
	fab?: React.ReactNode
	tabScreen?: boolean
}

export default function ScrollView({
	refreshControl,
	extraStyles,
	headerTransparent = false,
	children,
	fab,
	flexDirection = 'column',
	tabScreen = false,
	...props
}: ScrollViewProps) {
	const headerHeight = useHeaderHeight()
	const insets = useSafeAreaInsets()
	const bottomClearance = tabScreen
		? insets.bottom + spacing.xl
		: spacing.xl + Math.max(90, insets.bottom)
	return (
		<View style={{ flex: 1 }}>
			<RNScrollView
				{...props}
				refreshControl={refreshControl}
				contentInsetAdjustmentBehavior="automatic"
				contentContainerStyle={[
					{
						gap: spacing.xxl,
						marginHorizontal: spacing.lg,
						paddingBottom: bottomClearance,
						paddingTop: headerTransparent ? headerHeight + spacing.xxxl : spacing.lg,
						flexGrow: 1,
						flexDirection,
					},
					extraStyles,
				]}
			>
				{children}
			</RNScrollView>
			{fab && (
				<View style={{ position: 'absolute', bottom: 16, right: 16 }}>
					{fab}
				</View>
			)}
		</View>
	)
}
