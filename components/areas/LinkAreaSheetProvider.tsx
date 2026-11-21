import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react'

import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as Burnt from 'burnt'
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router'

import { tanstackKeys } from '@/constants'
import { useMqtt } from '@/context/MqttContext'
import { useNetwork } from '@/context/NetworkContext'
import { t } from '@/i18n'
import { areaLinkMutationFn } from '@/mutations/areas'
import { AppError } from '@/types/api'

import AreaBottomSheet from './AreaBottomSheet'

interface LinkAreaSheetContextValue {
	/** Expand the shared link-device sheet from wherever the user is. */
	open: () => void
}

const LinkAreaSheetContext = createContext<LinkAreaSheetContextValue | null>(
	null,
)

export function useLinkAreaSheet() {
	const context = useContext(LinkAreaSheetContext)
	if (!context) {
		throw new Error(
			'useLinkAreaSheet must be used inside LinkAreaSheetProvider',
		)
	}
	return context
}

/**
 * Hosts the "link a device" sheet once, above the tab bar, so both the Areas
 * and Schedules empty states can open the same flow in one tap without
 * switching tabs.
 */
export function LinkAreaSheetProvider({
	children,
}: {
	children: React.ReactNode
}) {
	const router = useRouter()
	const pathname = usePathname()
	const queryClient = useQueryClient()
	const { reconnect } = useMqtt()
	const { isNetworkConnected, isInternetReachable } = useNetwork()
	const bottomSheetRef = useRef<BottomSheetMethods>(null)
	const [linkCode, setLinkCode] = useState('')
	const { scanned } = useGlobalSearchParams<{ scanned?: string }>()

	const serverUnavailable = !(isNetworkConnected && isInternetReachable)

	const { mutate, isPending } = useMutation({
		mutationKey: ['linkArea'],
		mutationFn: areaLinkMutationFn,
		onError: (error: AppError) => {
			Burnt.toast({
				title:
					error.code === 'UNKNOWN_ERROR'
						? t('auth.genericError')
						: error.message,
				preset: 'error',
			})
		},
		onSuccess: async () => {
			Burnt.toast({ title: t('areas.linkedSuccess'), preset: 'done' })
			await queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
			reconnect()
			bottomSheetRef.current?.close()
			setLinkCode('')
		},
	})

	const open = useCallback(() => bottomSheetRef.current?.expand(), [])

	const submitCode = useCallback(() => {
		if (linkCode.length !== 32) {
			Burnt.dismissAllAlerts()
			Burnt.toast({ title: t('areas.linkCodeInvalid') })
			return
		}
		mutate(linkCode)
	}, [linkCode, mutate])

	const openScanner = useCallback(() => {
		bottomSheetRef.current?.close()
		router.push({
			pathname: '/(area)/scan',
			params: {
				from: pathname.startsWith('/schedules') ? 'schedules' : 'areas',
			},
		})
	}, [pathname, router])

	// The scanner returns the code as a route param; link it wherever the user
	// came from, then clear the param so it cannot run twice.
	useEffect(() => {
		if (!scanned) return

		const cleanedCode = scanned.trim()
		if (cleanedCode.length === 32) {
			mutate(cleanedCode)
		} else {
			Burnt.toast({ title: t('areas.linkCodeInvalid') })
		}
		router.setParams({ scanned: undefined })
	}, [scanned, mutate, router])

	return (
		<LinkAreaSheetContext.Provider value={{ open }}>
			{children}
			<AreaBottomSheet
				bottomSheetRef={bottomSheetRef}
				linkCode={linkCode}
				setLinkCode={setLinkCode}
				onLinkCodeSubmit={submitCode}
				onScanPress={openScanner}
				linkPending={isPending}
				serverUnavailable={serverUnavailable}
			/>
		</LinkAreaSheetContext.Provider>
	)
}
