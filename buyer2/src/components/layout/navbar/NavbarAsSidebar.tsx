"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import {
	AUTH_CHANGED_EVENT_NAME,
	getBuyerDisplayName,
	getBuyerGreetingName,
	getUser,
	isAuthenticated,
	logout,
} from "@/services/auth";
import type { BuyerUser } from "@/types/account";

type NavbarAsSidebarProps = {
	isOpen: boolean;
	onClose: () => void;
};

const accountLinks = [
	{ href: "/profile", icon: "fa-regular fa-user", label: "My Profile" },
	{ href: "/shops", icon: "fa-solid fa-table-columns", label: "Buyer Dashboard" },
	{ href: "/addresses", icon: "fa-solid fa-location-dot", label: "Address Management" },
	{ href: "/settings", icon: "fa-solid fa-gear", label: "Account Settings" },
];

const sellerOptionsLinks = [
	{ href: "#", icon: "fa-solid fa-chart-line", label: "Seller Dashboard" },
	{ href: "#", icon: "fa-solid fa-repeat", label: "Switch to Seller" },
	{ href: "#", icon: "fa-solid fa-store", label: "Start Selling" },
];

const quickAccessLinks = [
	{ href: "/deals", icon: "fa-solid fa-tag", label: "Today's Deals" },
	{ href: "/orders", icon: "fa-solid fa-clock-rotate-left", label: "Order History" },
	{ href: "/wishlist", icon: "fa-regular fa-heart", label: "Wishlist" },
	{ href: "/cart", icon: "fa-solid fa-cart-shopping", label: "Shopping Cart" },
];

export function NavbarAsSidebar({ isOpen, onClose }: NavbarAsSidebarProps) {
	const router = useRouter();
	const [loggedIn, setLoggedIn] = useState(false);
	const [userDisplayName, setUserDisplayName] = useState("Buyer");

	useEffect(() => {
		if (!isOpen) {
			return;
		}

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				onClose();
			}
		};

		window.addEventListener("keydown", onKeyDown);

		return () => {
			document.body.style.overflow = previousOverflow;
			window.removeEventListener("keydown", onKeyDown);
		};
	}, [isOpen, onClose]);

	useEffect(() => {
		const syncAuthState = () => {
			const user = getUser() as BuyerUser | null;
			const resolvedName = getBuyerDisplayName(user);

			setLoggedIn(isAuthenticated());
			setUserDisplayName(resolvedName);
		};

		syncAuthState();

		window.addEventListener("storage", syncAuthState);
		window.addEventListener(AUTH_CHANGED_EVENT_NAME, syncAuthState);

		return () => {
			window.removeEventListener("storage", syncAuthState);
			window.removeEventListener(AUTH_CHANGED_EVENT_NAME, syncAuthState);
		};
	}, []);

	const greetingName = useMemo(() => getBuyerGreetingName(userDisplayName), [userDisplayName]);

	const handleLogout = () => {
		logout();
		setLoggedIn(false);
		setUserDisplayName("Buyer");
		onClose();
		router.push("/login");
	};

	return (
		<div className={`fixed inset-0 z-[60] lg:hidden ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!isOpen}>
			<button
				type="button"
				className={`absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
				onClick={onClose}
				aria-label="Close menu backdrop"
			/>

			<aside
				className={`relative h-full w-[86%] max-w-[360px] overflow-y-auto bg-white shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
				role="dialog"
				aria-modal="true"
				aria-label="Account and lists"
			>
				{/* Top Branding Bar with Official Logo */}
				<div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 shadow-xs">
					<div onClick={onClose} className="cursor-pointer">
						<OpenedTradeLogo size="sm" />
					</div>
					<button
						type="button"
						onClick={onClose}
						className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200"
						aria-label="Close menu"
					>
						<i className="fa-solid fa-xmark text-sm" />
					</button>
				</div>

				{/* User Greeting Bar */}
				<div className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-slate-950 shadow-xs">
					<div className="flex items-center gap-2.5 text-sm font-bold">
						<i className="fa-regular fa-user" />
						<span>{loggedIn ? `Hi, ${greetingName}` : "Account & Lists"}</span>
					</div>
				</div>

				<div className="px-4 py-4">
					<div className="border-b border-gray-100 pb-4">
						{loggedIn ? (
							<div className="space-y-2">
								<p className="text-center text-sm text-slate-700">Signed in as <span className="font-bold text-slate-900">{userDisplayName}</span></p>
								<button
									type="button"
									onClick={handleLogout}
									className="inline-flex w-full items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
								>
									Logout
								</button>
							</div>
						) : (
							<>
								<Link
									href="/login"
									onClick={onClose}
									className="inline-block w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 text-center text-sm font-bold text-slate-950 shadow-xs transition-all hover:brightness-105"
								>
									Sign in
								</Link>
								<p className="mt-2 text-center text-xs text-slate-500">
									New customer?{" "}
									<Link href="/signup" onClick={onClose} className="font-bold text-amber-600 hover:text-amber-700 hover:underline">
										Start here.
									</Link>
								</p>
							</>
						)}
					</div>

					<div className="border-b border-gray-100 py-3">
						<p className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">Your Account</p>
						<div className="mt-2 space-y-1">
							{accountLinks.map((item) => (
								<Link
									key={item.label}
									href={item.href}
									onClick={onClose}
									className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-900"
								>
									<i className={`${item.icon} w-4 text-xs text-amber-500`} />
									<span>{item.label}</span>
								</Link>
							))}
						</div>
					</div>

					<div className="border-b border-gray-100 py-3">
						<p className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">Seller Options</p>
						<div className="mt-2 space-y-1">
							{sellerOptionsLinks.map((item) => (
								<Link
									key={item.label}
									href={item.href}
									onClick={onClose}
									className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-900"
								>
									<i className={`${item.icon} w-4 text-xs text-amber-500`} />
									<span>{item.label}</span>
								</Link>
							))}
						</div>
					</div>

					<div className="py-3">
						<p className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">Quick Access</p>
						<div className="mt-2 space-y-1">
							{quickAccessLinks.map((item) => (
								<Link
									key={item.label}
									href={item.href}
									onClick={onClose}
									className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-900"
								>
									<i className={`${item.icon} w-4 text-xs text-amber-500`} />
									<span>{item.label}</span>
								</Link>
							))}
						</div>
					</div>
				</div>
			</aside>
		</div>
	);
}
