import { RefObject } from 'react'
import { Text } from 'react-native'

import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { Portal } from '@gorhom/portal'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import BottomSheet from '@/components/layout/BottomSheet'
import Button from '@/components/ui/Button'
import { Picker } from '@/components/ui/Picker'
import { t } from '@/i18n'

const DURATION_OPTIONS = [5, 10, 15, 30, 60].map((value) => ({
	label: `${value} min`,
	value,
}))

export default function StationActionSheet({
	sheetRef,
	mode,
	minutes,
	onMinutesChange,
	onConfirm,
}: {
	sheetRef: RefObject<BottomSheetMethods | null>
	mode: 'start' | 'stop'
	minutes: number
	onMinutesChange: (minutes: number) => void
	onConfirm: () => void
}) {
	const insets = useSafeAreaInsets()
	const close = () => sheetRef.current?.close()
	const isStart = mode === 'start'

	return (
		<Portal>
			<BottomSheet
				ref={sheetRef}
				dynamicSizing
				extraStyles={{ paddingBottom: insets.bottom + 32 }}
			>
				<Text className="text-title-medium font-medium text-on-background">
					{isStart ? t('ui.startStationTitle') : t('ui.stopStationTitle')}
				</Text>
				<Text className="text-body-medium text-on-surface-variant">
					{isStart ? t('ui.startStationBody') : t('ui.stopStationBody')}
				</Text>

				{isStart && (
					<Picker
						options={DURATION_OPTIONS}
						selectedValue={minutes}
						onValueChange={onMinutesChange}
						modifier={['outlined', 'full']}
					/>
				)}

				<Button
					label={isStart ? t('ui.startAction') : t('ui.stopAction')}
					variant={isStart ? 'primary' : 'destructive'}
					modifier={['full', 'tall']}
					onPress={() => {
						onConfirm()
						close()
					}}
				/>
				<Button
					label={t('ui.cancel')}
					variant="tertiary"
					modifier={['full', 'tall']}
					onPress={close}
				/>
			</BottomSheet>
		</Portal>
	)
}
