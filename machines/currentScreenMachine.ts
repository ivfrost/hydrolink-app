import { QueryClient } from '@tanstack/react-query'
import { assign, fromPromise, setup } from 'xstate'

import { tanstackKeys } from '@/constants'
import { MqttContextType } from '@/context/MqttContext'
import { areaUpdateMutationFn } from '@/mutations/areas'
import { areasQueryFn } from '@/queries/areas'
import { AppError } from '@/types/api'
import { AreaDbData, AreaUpdatePayload } from '@/types/area'

export const currentScreenMachine = setup({
	types: {
		input: {} as {
			queryClient: QueryClient
			mqtt: MqttContextType
		},
		context: {} as {
			queryClient: QueryClient
			mqtt: MqttContextType
			areas: AreaDbData[] | undefined
			error: AppError | null
			pendingSave: Partial<AreaUpdatePayload> | null
			pendingStationActions: Record<number, { targetState: 'Running' | 'Idle' }>
		},
		events: {} as
			| { type: 'LOAD' }
			| { type: 'SAVE'; payload: Partial<AreaUpdatePayload> }
			| { type: 'DISCARD' }
			| { type: 'RETRY' }
			| { type: 'RETRY_MQTT' }
			| {
					type: 'INITIATE_STATION_ACTION'
					stationId: number
					targetState: 'Running' | 'Idle'
			  }
			// Fired when the device never confirms a pending station action, so the
			// UI does not spin forever. Clears the pending entry.
			| {
					type: 'STATION_ACTION_TIMEOUT'
					stationId: number
			  }
			// Fired when MQTT receives actual hardware state confirmation from ESP
			| {
					type: 'STATION_STATE_CONFIRMED'
					stationId: number
					state: 'Running' | 'Idle'
			  },
	},
	actors: {
		fetchAreas: fromPromise<AreaDbData[], { queryClient: QueryClient }>(
			async ({ input }) => {
				return input.queryClient.fetchQuery({
					queryKey: tanstackKeys.AREAS,
					queryFn: areasQueryFn,
				})
			},
		),
		requestMqttData: fromPromise<void, { mqtt: MqttContextType }>(
			async ({ input }) => {
				// The read channel may still be connecting when the screen opens.
				// The provider requests a snapshot once it connects, so there is
				// nothing to do yet.
				if (!input.mqtt.isReady) return
				input.mqtt.requestStatusSnapshot()
			},
		),
		saveArea: fromPromise<
			AreaDbData,
			{ queryClient: QueryClient; payload: Partial<AreaUpdatePayload> }
		>(async ({ input }) => {
			const result = await areaUpdateMutationFn(input.payload)
			await input.queryClient.invalidateQueries({
				queryKey: tanstackKeys.AREAS,
				refetchType: 'all',
			})
			return result
		}),
	},
	actions: {
		syncAreaState: () => {},
		resetAreaState: () => {},
	},
}).createMachine({
	id: 'currentScreen',
	initial: 'loading',
	context: ({ input }) => ({
		queryClient: input.queryClient,
		mqtt: input.mqtt,
		areas: undefined,
		error: null,
		pendingSave: null,
		pendingStationActions: {},
	}),
	states: {
		loading: {
			invoke: {
				src: 'fetchAreas',
				input: ({ context }) => ({ queryClient: context.queryClient }),
				onDone: {
					target: 'requestMqttData',
					actions: assign({
						areas: ({ event }) => event.output,
					}),
				},
				onError: {
					target: 'failure',
					actions: assign({
						error: ({ event }) => event.error as AppError,
					}),
				},
			},
		},
		requestMqttData: {
			invoke: {
				src: 'requestMqttData',
				input: ({ context }) => ({ mqtt: context.mqtt }),
				onDone: { target: 'success' },
				onError: {
					target: 'failure',
					actions: assign({
						error: ({ event }) => event.error as AppError,
					}),
				},
			},
		},
		success: {
			always: [
				{
					target: 'empty',
					guard: ({ context }) => !context.areas || context.areas.length === 0,
				},
				{ target: 'ready' },
			],
		},
		empty: {
			on: {
				RETRY: { target: 'loading' },
			},
		},
		ready: {
			entry: 'syncAreaState',
			on: {
				SAVE: {
					target: 'saving',
					actions: assign({
						pendingSave: ({ event }) => event.payload,
					}),
				},
				DISCARD: { actions: 'resetAreaState' },
				RETRY: { target: 'loading' },
				RETRY_MQTT: { target: 'requestMqttData' },
				INITIATE_STATION_ACTION: {
					actions: assign(({ context, event }) => ({
						pendingStationActions: {
							...context.pendingStationActions,
							[event.stationId]: { targetState: event.targetState },
						},
					})),
				},
				STATION_ACTION_TIMEOUT: {
					actions: assign(({ context, event }) => {
						if (!(event.stationId in context.pendingStationActions)) return {}
						const { [event.stationId]: _, ...rest } =
							context.pendingStationActions
						return { pendingStationActions: rest }
					}),
				},
				// Triggered when MQTT listener receives confirmed status from the ESP device
				STATION_STATE_CONFIRMED: {
					actions: assign(({ context, event }) => {
						const pending = context.pendingStationActions[event.stationId]

						// Clear loading/pending state once confirmed state matches expected target state
						if (pending && pending.targetState === event.state) {
							const { [event.stationId]: _, ...rest } =
								context.pendingStationActions
							return { pendingStationActions: rest }
						}

						return {}
					}),
				},
			},
		},
		saving: {
			invoke: {
				src: 'saveArea',
				input: ({ context }) => ({
					queryClient: context.queryClient,
					payload: context.pendingSave!,
				}),
				onDone: {
					target: 'ready',
					actions: assign({
						areas: ({ context, event }) =>
							context.areas?.map((a) =>
								a.key === event.output.key ? event.output : a,
							),
						pendingSave: () => null,
						error: () => null,
					}),
				},
				onError: {
					target: 'failure',
					actions: assign({
						error: ({ event }) => event.error as AppError,
						pendingSave: () => null,
					}),
				},
			},
		},
		failure: {
			on: {
				RETRY: { target: 'loading' },
				RETRY_MQTT: { target: 'requestMqttData' },
			},
		},
	},
})
