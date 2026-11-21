import { Children, Fragment } from 'react'
import { StyleProp, View, ViewStyle } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

export interface CardProps {
	flexDirection?: 'column' | 'row'
	children: React.ReactNode
	elevation?: number
	dividerDisabled?: boolean
	overflow?: 'visible' | 'hidden'
	/** Set false for row lists; the rows carry their own 16dp padding so the ripple is full-bleed. */
	padded?: boolean
	extraStyles?: StyleProp<ViewStyle>
}

export default function Card({
	flexDirection = 'column',
	children,
	elevation = 0,
	dividerDisabled = false,
	overflow = 'visible',
	padded = true,
	extraStyles,
}: CardProps) {
	const { colors, mode } = useMaterialTheme()
	const items = Children.toArray(children)
	const background =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	return (
		<View
			className="rounded-md3-lg"
			style={[
				{
					flexDirection: flexDirection,
					backgroundColor: background,
					paddingHorizontal: padded ? 16 : 0,
					elevation: elevation,
					overflow: overflow,
				},
				extraStyles,
			]}
		>
			{items.map((child, index) => (
				<Fragment key={index}>
					<View
						style={{
							flex: 1,
						}}
					>
						{child}
					</View>
					{!dividerDisabled && index < items.length - 1 && (
						<View
							style={{
								width: flexDirection === 'row' ? 1 : '100%',
								height: flexDirection === 'row' ? '100%' : 1,
								marginVertical: 'auto',
								backgroundColor: colors.outlineVariant,
							}}
						/>
					)}
				</Fragment>
			))}
		</View>
	)
}
