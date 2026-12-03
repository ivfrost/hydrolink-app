import { RefObject } from 'react'

import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { Portal } from '@gorhom/portal'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import BottomSheet from '@/components/layout/BottomSheet'
import Button from '@/components/ui/Button'
import { t } from '@/i18n'

export default function ImageOptionsSheet({
	sheetRef,
	hasImage,
	onReplace,
	onRemove,
}: {
	sheetRef: RefObject<BottomSheetMethods | null>
	hasImage: boolean
	onReplace: () => void
	onRemove: () => void
}) {
	const insets = useSafeAreaInsets()
	const close = () => sheetRef.current?.close()

	return (
		<Portal>
			<BottomSheet
				ref={sheetRef}
				dynamicSizing
				extraStyles={{ paddingBottom: insets.bottom + 32 }}
			>
				<Button
					label={hasImage ? t('common.replaceImage') : t('common.addImage')}
					icon={hasImage ? 'image-edit-outline' : 'image-plus'}
					modifier={['full', 'tall']}
					onPress={() => {
						onReplace()
						close()
					}}
				/>
				{hasImage ? (
					<Button
						label={t('common.removeImage')}
						variant="destructive"
						icon="trash-can-outline"
						modifier={['full', 'tall']}
						onPress={() => {
							onRemove()
							close()
						}}
					/>
				) : null}
			</BottomSheet>
		</Portal>
	)
}
