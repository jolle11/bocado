import {
	createFileRoute,
	Link,
	Outlet,
	redirect,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	ArrowUp,
	CalendarDays,
	Check,
	Keyboard,
	MessageCircle,
	PanelLeftClose,
	PanelLeftOpen,
	Plus,
	Settings,
	Users,
	UtensilsCrossed,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppLoadingShell } from "#/components/app-loading-shell";
import { BrandMark, Wordmark } from "#/components/brand";
import { ComposerSheet } from "#/components/composer-sheet";
import { DisplayControls } from "#/components/display-controls";
import { EDIT_MEAL_FORM_ID, NEW_MEAL_FORM_ID } from "#/components/meal-editors";
import { Kbd, ShortcutsDialog } from "#/components/shortcuts-dialog";
import { Button } from "#/components/ui/button";
import { useAuth, useSessionRefresh } from "#/lib/auth";
import { useComposer, useHotkey, validateComposerSearch } from "#/lib/composer";
import { useT } from "#/lib/i18n";
import { pb } from "#/lib/pocketbase";
import { updateReminderTimeZone, usePreferencesSync } from "#/lib/preferences";
import { restorePushSubscription } from "#/lib/push-notifications";
import { usePatients, useShareComments } from "#/lib/queries";
import { useOfflineSync } from "#/lib/use-offline-sync";

export const Route = createFileRoute("/_app")({
	head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
	validateSearch: validateComposerSearch,
	beforeLoad: () => {
		if (typeof window !== "undefined" && !pb.authStore.isValid) {
			throw redirect({ to: "/login" });
		}
	},
	component: AppLayout,
});

function AppLayout() {
	const { isLoggedIn, isReady, user } = useAuth();
	const navigate = useNavigate();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const mainRef = useRef<HTMLElement>(null);
	const [showScrollToTop, setShowScrollToTop] = useState(false);
	const search = Route.useSearch();
	const composer = useComposer();
	const t = useT();
	usePreferencesSync(() => {
		updateReminderTimeZone();
		restorePushSubscription().catch((error) => {
			console.error("Could not restore push subscription", error);
		});
	});
	useSessionRefresh();
	useOfflineSync(user?.id);
	useHotkey("n", () => composer.openNew(), isLoggedIn);
	const isHistoryPage = pathname === "/history";
	const isEditPage = pathname.startsWith("/edit/");

	const scrollToTop = () => {
		mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
	};

	useEffect(() => {
		if (isReady && !isLoggedIn) {
			navigate({ to: "/login" });
		}
	}, [isLoggedIn, isReady, navigate]);

	useEffect(() => {
		setShowScrollToTop(
			pathname === "/history" && (mainRef.current?.scrollTop ?? 0) >= 600,
		);
	}, [pathname]);

	if (!isReady) return <AppLoadingShell />;
	if (!isLoggedIn) return null;

	return (
		<div className="relative mx-auto flex h-dvh w-full flex-col overflow-hidden print:block print:h-auto print:max-w-none print:overflow-visible md:max-w-none md:flex-row">
			<DesktopSidebar onAdd={() => composer.openNew()} />
			<ComposerSheet search={search} onClose={composer.close} />
			<main
				ref={mainRef}
				className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain print:overflow-visible print:p-0 px-4 pt-4 pb-32 md:px-7 md:pt-7 md:pb-10 lg:px-10"
				onScroll={(event) => {
					if (isHistoryPage) {
						setShowScrollToTop(event.currentTarget.scrollTop >= 600);
					}
				}}
			>
				<div className="mx-auto w-full max-w-lg md:max-w-6xl">
					<div className="mb-4 flex items-center justify-between print:hidden md:hidden">
						<Link to="/app" aria-label="Bocado">
							<Wordmark />
						</Link>
						<DisplayControls />
					</div>
					<Outlet />
				</div>
			</main>
			{isHistoryPage && showScrollToTop && (
				<Button
					type="button"
					size="icon"
					className="absolute right-4 bottom-[calc(env(safe-area-inset-bottom)+6rem)] z-20 rounded-full shadow-lg md:hidden"
					onClick={scrollToTop}
					aria-label={t.nav.backToTop}
				>
					<ArrowUp className="size-5" />
				</Button>
			)}
			<nav className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] print:hidden md:hidden">
				<div className="pointer-events-auto mx-auto grid max-w-md grid-cols-4 items-center rounded-full border border-nav-foreground/20 bg-nav px-2 py-1.5 shadow-lg text-nav-foreground">
					<NavItem
						to="/app"
						icon={<UtensilsCrossed className="size-5" />}
						label={t.nav.today}
					/>
					{pathname === "/new" || isEditPage ? (
						<button
							type="submit"
							form={isEditPage ? EDIT_MEAL_FORM_ID : NEW_MEAL_FORM_ID}
							className="justify-self-center"
							aria-label={
								isEditPage ? t.form.saveChanges : t.form.saveEntry.meal
							}
						>
							<span className="flex size-12 items-center justify-center rounded-full bg-brand text-brand-foreground">
								<Check className="size-7" />
							</span>
						</button>
					) : (
						<Link
							to="/new"
							search={{ mealType: undefined }}
							className="justify-self-center"
							aria-label={t.common.addMeal}
						>
							<span className="flex size-12 items-center justify-center rounded-full bg-brand text-brand-foreground">
								<Plus className="size-7" />
							</span>
						</Link>
					)}
					<NavItem
						to="/history"
						icon={<CalendarDays className="size-5" />}
						label={t.nav.diary}
						onClick={(event) => {
							if (isHistoryPage) {
								event.preventDefault();
								scrollToTop();
							}
						}}
					/>
					<NavItem
						to="/settings"
						icon={<Settings className="size-5" />}
						label={t.nav.settings}
					/>
				</div>
			</nav>
		</div>
	);
}

function NavItem({
	to,
	icon,
	label,
	onClick,
}: {
	to: string;
	icon: React.ReactNode;
	label: string;
	onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}) {
	return (
		<Link
			to={to}
			className="flex flex-col items-center gap-0.5 rounded-full py-1.5 text-nav-foreground/75 text-[11px] font-medium transition-colors [&.active]:font-bold [&.active]:text-brand"
			activeProps={{ className: "active" }}
			onClick={onClick}
		>
			{icon}
			{label}
		</Link>
	);
}

const SIDEBAR_COLLAPSED_KEY = "bocado:sidebar-collapsed";

function DesktopSidebar({ onAdd }: { onAdd: () => void }) {
	const [prefersCollapsed, setCollapsed] = useState(false);
	const [isNarrow, setIsNarrow] = useState(false);
	// Tablets always get the icon rail.
	const collapsed = prefersCollapsed || isNarrow;
	const [shortcutsOpen, setShortcutsOpen] = useState(false);
	const t = useT();
	const { data: patients } = usePatients();
	const hasPatients = Boolean(patients?.length);

	useEffect(() => {
		setCollapsed(localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1");
		const narrow = window.matchMedia("(max-width: 1023px)");
		const sync = () => setIsNarrow(narrow.matches);
		sync();
		narrow.addEventListener("change", sync);
		return () => narrow.removeEventListener("change", sync);
	}, []);

	const toggleCollapsed = () => {
		setCollapsed((current) => {
			localStorage.setItem(SIDEBAR_COLLAPSED_KEY, current ? "0" : "1");
			return !current;
		});
	};

	useHotkey("[", toggleCollapsed);
	useHotkey("?", () => setShortcutsOpen(true));

	return (
		<aside
			className={`hidden shrink-0 flex-col gap-6 bg-nav py-7 text-nav-foreground print:hidden! transition-[width] duration-200 md:flex ${
				collapsed ? "w-[4.75rem] items-center px-3" : "w-60 px-4"
			}`}
		>
			<div
				className={`flex items-center ${collapsed ? "flex-col gap-3" : "justify-between"}`}
			>
				<Link to="/app" className={collapsed ? "" : "px-2"} aria-label="Bocado">
					{collapsed ? (
						<BrandMark className="h-9 w-auto text-brand" />
					) : (
						<Wordmark className="text-[1.75rem]" />
					)}
				</Link>
				<button
					type="button"
					onClick={toggleCollapsed}
					className="hidden size-8 items-center justify-center rounded-full text-nav-foreground/75 hover:bg-white/10 hover:text-nav-foreground lg:flex"
					aria-label={collapsed ? t.nav.expandMenu : t.nav.collapseMenu}
					title={collapsed ? t.nav.expandMenuTitle : t.nav.collapseMenuTitle}
				>
					{collapsed ? (
						<PanelLeftOpen className="size-4" />
					) : (
						<PanelLeftClose className="size-4" />
					)}
				</button>
			</div>
			<Button
				type="button"
				variant="brand"
				size={collapsed ? "icon" : "lg"}
				className={collapsed ? "size-12" : "w-full justify-start"}
				onClick={onAdd}
				title={t.nav.addMealTitle}
				aria-label={t.common.addMeal}
			>
				<Plus className="size-5" />
				{!collapsed && (
					<>
						{t.common.addMeal}
						<Kbd className="ml-auto border-brand-foreground/30 bg-transparent text-brand-foreground/80">
							N
						</Kbd>
					</>
				)}
			</Button>
			<nav
				className="flex w-full flex-col gap-1"
				aria-label={t.nav.mainNavigation}
			>
				<SidebarItem
					to="/app"
					icon={<UtensilsCrossed className="size-5" />}
					label={t.nav.today}
					collapsed={collapsed}
				/>
				<SidebarItem
					to="/history"
					icon={<CalendarDays className="size-5" />}
					label={t.nav.diary}
					matches={["/history", "/week", "/calendar", "/trends"]}
					collapsed={collapsed}
				/>
				<SidebarItem
					to="/comments"
					icon={<MessageCircle className="size-5" />}
					label={t.nav.comments}
					badge={<UnreadBadge />}
					collapsed={collapsed}
				/>
				{hasPatients && (
					<SidebarItem
						to="/patients"
						icon={<Users className="size-5" />}
						label={t.patients.title}
						collapsed={collapsed}
					/>
				)}
				<SidebarItem
					to="/settings"
					icon={<Settings className="size-5" />}
					label={t.nav.settings}
					collapsed={collapsed}
				/>
			</nav>
			<div
				className={`mt-auto flex gap-3 ${collapsed ? "flex-col items-center" : "items-center justify-between"}`}
			>
				<DisplayControls vertical={collapsed} />
				<button
					type="button"
					onClick={() => setShortcutsOpen(true)}
					className="flex items-center gap-2 rounded-full px-2 py-1.5 text-nav-foreground/75 text-xs hover:bg-white/10 hover:text-nav-foreground"
					aria-label={t.nav.shortcuts}
					title={t.nav.shortcutsTitle}
				>
					<Keyboard className="size-4" />
					{!collapsed && (
						<Kbd className="border-white/30 bg-transparent text-nav-foreground/80">
							?
						</Kbd>
					)}
				</button>
			</div>
			<ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
		</aside>
	);
}

function SidebarItem({
	to,
	icon,
	label,
	matches,
	collapsed,
	badge,
}: {
	to: string;
	icon: React.ReactNode;
	label: string;
	matches?: string[];
	collapsed: boolean;
	badge?: React.ReactNode;
}) {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const isActive = (matches ?? [to]).includes(pathname);

	return (
		<Link
			to={to}
			title={collapsed ? label : undefined}
			aria-label={collapsed ? label : undefined}
			className={`flex items-center gap-3 rounded-full py-2.5 font-medium text-sm transition-colors ${
				collapsed ? "justify-center px-0" : "px-3"
			} ${
				isActive
					? "bg-white/12 font-bold text-brand"
					: "text-nav-foreground/80 hover:bg-white/10 hover:text-nav-foreground"
			}`}
		>
			<span className="relative">
				{icon}
				{collapsed && badge && (
					<span className="absolute -top-1.5 -right-1.5">{badge}</span>
				)}
			</span>
			{!collapsed && label}
			{!collapsed && badge && <span className="ml-auto">{badge}</span>}
		</Link>
	);
}

export function useUnreadComments() {
	const { data } = useShareComments();
	return (data ?? []).filter((comment) => !comment.read).length;
}

function UnreadBadge() {
	const unread = useUnreadComments();
	const t = useT();
	if (!unread) return null;
	return (
		<span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 font-bold text-[10px] text-brand-foreground">
			{unread}
			<span className="sr-only"> {t.nav.unread}</span>
		</span>
	);
}
