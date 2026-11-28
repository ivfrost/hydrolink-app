import { RefObject, useCallback, useEffect, useState } from 'react'
import { BackHandler, Keyboard, StyleProp, ViewStyle } from 'react-native'

import GorhomBottomSheet, {
	BottomSheetProps as GorhomBottomSheetProps,
	BottomSheetBackdrop,
	BottomSheetView,
	useBottomSheetSpringConfigs,
} from '@gorhom/bottom-sheet'
import { BottomSheetDefaultBackdropProps } from '@gorhom/bottom-sheet/lib/typescript/components/bottomSheetBackdrop/types'
import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { spacing } from '@/theme'

interface BottomSheetProps extends GorhomBottomSheetProps {
	ref: RefObject<BottomSheetMethods | null>
	extraStyles?: StyleProp<ViewStyle>
	/** Size the sheet to its content instead of fixed snap points. */
	dynamicSizing?: boolean
}

export default function BottomSheet({
	ref,
	snapPoints = [200, 500],
	children,
	extraStyles,
	onChange,
	dynamicSizing = false,
}: BottomSheetProps) {
	const { colors, mode } = useMaterialTheme()
	const background =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest
	const [sheetIndex, setSheetIndex] = useState(-1)

	// The non-modal gorhom sheet doesn't consume the hardware back button on
	// Android, so the screen underneath would pop while the sheet stayed open.
	// Close the sheet instead whenever it is visible.
	useEffect(() => {
		if (sheetIndex < 0) return
		const subscription = BackHandler.addEventListener(
			'hardwareBackPress',
			() => {
				ref.current?.close()
				return true
			},
		)
		return () => subscription.remove()
	}, [ref, sheetIndex])

	const animConfigs = useBottomSheetSpringConfigs({
		mass: 1,
		damping: 35,
		stiffness: 250,
		overshootClamping: true,
	})

	const renderBackdrop = useCallback(
		(props: BottomSheetDefaultBackdropProps) => (
			<BottomSheetBackdrop
				{...props}
				disappearsOnIndex={-1}
				appearsOnIndex={0}
				pressBehavior="close"
			/>
		),
		[],
	)

	return (
		<GorhomBottomSheet
			ref={ref}
			snapPoints={dynamicSizing ? undefined : snapPoints}
			enablePanDownToClose
			enableDynamicSizing={dynamicSizing}
			keyboardBehavior="interactive"
			keyboardBlurBehavior="restore"
			backdropComponent={renderBackdrop}
			backgroundStyle={{ backgroundColor: background }}
			handleIndicatorStyle={{
				backgroundColor: colors.outline,
			}}
			animationConfigs={animConfigs}
			animateOnMount={false}
			index={-1}
			onChange={(index, position, type) => {
				if (index < 0) Keyboard.dismiss()
				setSheetIndex(index)
				onChange?.(index, position, type)
			}}
		>
			<BottomSheetView
				style={[
					{
						marginHorizontal: spacing.lg,
						marginVertical: spacing.lg,
						gap: spacing.lg,
					},
					extraStyles,
				]}
			>
				{children}
			</BottomSheetView>
		</GorhomBottomSheet>
	)
}
