"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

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
	{ href: "/wishlist", icon: "fa-regular fa-heart", label: "Watchlist" },
	{ href: "/orders", icon: "fa-solid fa-rotate-left", label: "Returns & Orders" },
	{ href: "/reviews", icon: "fa-regular fa-star", label: "My Reviews" },
	{ href: "/messages", icon: "fa-solid fa-headset", label: "Customer Service" },
	{ href: "/orders", icon: "fa-solid fa-truck-fast", label: "Track Order" },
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
		window.addEventListener("focus", syncAuthState);
		window.addEventListener(AUTH_CHANGED_EVENT_NAME, syncAuthState);

		return () => {
			window.removeEventListener("storage", syncAuthState);
			window.removeEventListener("focus", syncAuthState);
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
		router.refresh();
	};

	return (
		<div className={`fixed inset-0 z-[60] lg:hidden ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!isOpen}>
			<button
				type="button"
				className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
				onClick={onClose}
				aria-label="Close menu backdrop"
			/>

			<aside
				className={`relative h-full w-[86%] max-w-[360px] overflow-y-auto bg-white shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
				role="dialog"
				aria-modal="true"
				aria-label="Account and lists"
			>
				<div className="sticky top-0 z-10 bg-dark-secondary px-4 py-3 text-white">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2.5 text-lg font-semibold">
							<i className="fa-regular fa-user" />
							<span>{loggedIn ? `Hi, ${greetingName}` : "Account & Lists"}</span>
						</div>
						<button type="button" onClick={onClose} className="text-xl text-white transition-colors hover:text-gray-300" aria-label="Close menu">
							<i className="fa-solid fa-xmark" />
						</button>
					</div>
				</div>

				<div className="px-4 py-4">
					<div className="border-b border-gray-200 pb-4">
						{loggedIn ? (
							<div className="space-y-2">
								<p className="text-center text-sm text-gray-700">Signed in as <span className="font-semibold">{userDisplayName}</span></p>
								<button
									type="button"
									onClick={handleLogout}
									className="inline-flex w-full items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400"
								>
									Logout
								</button>
							</div>
						) : (
							<>
								<Link href="/login" onClick={onClose} className="inline-block w-full rounded-md bg-primary px-4 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark">
									Sign In
								</Link>
								<p className="mt-2 text-center text-sm text-gray-700">
									New customer? <Link href="/signup" onClick={onClose} className="font-medium text-blue-600 hover:text-primary">Start here</Link>
								</p>
							</>
						)}
					</div>

					<SidebarSection title="Your Account" links={accountLinks} onNavigate={onClose} />
					<SidebarSection title="Seller Options" links={sellerOptionsLinks} onNavigate={onClose} sectionClassName="mt-7" />
					<SidebarSection title="Quick Access" links={quickAccessLinks} onNavigate={onClose} sectionClassName="mt-7" />
				</div>
			</aside>
		</div>
	);
}

type SidebarSectionProps = {
	title: string;
	links: { href: string; icon: string; label: string }[];
	onNavigate: () => void;
	sectionClassName?: string;
};

function SidebarSection({ title, links, onNavigate, sectionClassName = "" }: SidebarSectionProps) {
	return (
		<section className={sectionClassName}>
			<h3 className="border-b border-gray-200 pb-2 text-base font-bold text-gray-900">{title}</h3>
			<ul className="mt-3 space-y-2.5 text-sm font-medium text-gray-800">
				{links.map((link) => (
					<li key={`${title}-${link.label}`}>
						<Link
							href={link.href}
							onClick={onNavigate}
							className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-gray-100 hover:text-primary"
						>
							<i className={`${link.icon} w-5 text-center`} />
							<span>{link.label}</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
