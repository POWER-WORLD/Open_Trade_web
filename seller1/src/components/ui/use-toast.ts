'use client';

import { useState, useEffect } from "react"

const TOAST_LIMIT = 5
const DEFAULT_TOAST_DURATION_MS = 5000

let count = 0
function generateId() {
	count = (count + 1) % Number.MAX_VALUE
	return count.toString()
}

const toastTimers = new Map<string, ReturnType<typeof setTimeout>>()

const clearToastTimer = (id: string) => {
	const existing = toastTimers.get(id)
	if (existing) {
		clearTimeout(existing)
		toastTimers.delete(id)
	}
}

const scheduleToastTimer = (id: string, duration: number | undefined, dismiss: () => void) => {
	clearToastTimer(id)
	if (duration === Infinity) {
		return
	}
	const timeout = setTimeout(() => {
		toastTimers.delete(id)
		dismiss()
	}, duration || DEFAULT_TOAST_DURATION_MS)
	toastTimers.set(id, timeout)
}

const toastStore = {
	state: {
		toasts: [],
	},
	listeners: [],

	getState: () => toastStore.state,

	setState: (nextState) => {
		if (typeof nextState === 'function') {
			toastStore.state = nextState(toastStore.state)
		} else {
			toastStore.state = { ...toastStore.state, ...nextState }
		}

		toastStore.listeners.forEach(listener => listener(toastStore.state))
	},

	subscribe: (listener) => {
		toastStore.listeners.push(listener)
		return () => {
			toastStore.listeners = toastStore.listeners.filter(l => l !== listener)
		}
	}
}

export const toast = ({ ...props }) => {
	const id = generateId()

	const dismiss = () => {
		clearToastTimer(id)
		toastStore.setState((state) => ({
			...state,
			toasts: state.toasts.filter((t) => t.id !== id),
		}))
	}

	const update = (nextProps) => {
		toastStore.setState((state) => ({
			...state,
			toasts: state.toasts.map((t) =>
				t.id === id ? { ...t, ...nextProps } : t
			),
		}))
		if ('duration' in nextProps) {
			scheduleToastTimer(id, nextProps.duration, dismiss)
		}
	}

	toastStore.setState((state) => {
		const nextToasts = [
			{ ...props, id, dismiss },
			...state.toasts,
		]
		const overflowToasts = nextToasts.slice(TOAST_LIMIT)
		overflowToasts.forEach((overflowToast) => clearToastTimer(overflowToast.id))
		return {
			...state,
			toasts: nextToasts.slice(0, TOAST_LIMIT),
		}
	})

	scheduleToastTimer(id, props.duration, dismiss)

	return {
		id,
		dismiss,
		update,
	}
}

export function useToast() {
	const [state, setState] = useState(toastStore.getState())

	useEffect(() => {
		const unsubscribe = toastStore.subscribe((nextState) => {
			setState(nextState)
		})

		return unsubscribe
	}, [])

	return {
		toast,
		toasts: state.toasts,
	}
}