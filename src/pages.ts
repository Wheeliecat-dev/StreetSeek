import { createElement, lazy, useState, type ComponentType } from 'react';

interface Preloaded { preload: () => Promise<unknown> }

/**
 * A page that is fetched when it is needed. Once fetched ahead it shows at once: lazy() alone
 * would still show a loader for a moment, which spoils the slides between screens.
 */
function onDemand<P extends object>(load: () => Promise<ComponentType<P>>): ComponentType<P> & Preloaded {
  let ready: ComponentType<P> | undefined;
  const preload = () => load().then((component) => ({ default: ready = component }));
  const Later = lazy(preload) as unknown as ComponentType<P>;
  const Page = (props: P) => {
    // Stays the same while it is on screen, or the page would start again.
    const [Shown] = useState(() => ready ?? Later);
    return createElement(Shown, props);
  };
  return Object.assign(Page, { preload });
}

export const AccountPage = onDemand(() => import('./components/AccountPage').then((m) => m.AccountPage));
export const AnthemPage = onDemand(() => import('./components/AnthemPage').then((m) => m.AnthemPage));
export const BadgesPage = onDemand(() => import('./components/BadgesPage').then((m) => m.BadgesPage));
export const CapitalsPage = onDemand(() => import('./components/CapitalsPage').then((m) => m.CapitalsPage));
export const ChallengePage = onDemand(() => import('./components/ChallengePage').then((m) => m.ChallengePage));
export const DailyPage = onDemand(() => import('./components/DailyPage').then((m) => m.DailyPage));
export const DuelLobby = onDemand(() => import('./components/DuelLobby').then((m) => m.DuelLobby));
export const DuelScreen = onDemand(() => import('./components/DuelScreen').then((m) => m.DuelScreen));
export const FinalResults = onDemand(() => import('./components/FinalResults').then((m) => m.FinalResults));
export const FlagPage = onDemand(() => import('./components/FlagPage').then((m) => m.FlagPage));
export const FriendsPage = onDemand(() => import('./components/FriendsPage').then((m) => m.FriendsPage));
export const GameScreen = onDemand(() => import('./components/GameScreen').then((m) => m.GameScreen));
export const HelpPage = onDemand(() => import('./components/HelpPage').then((m) => m.HelpPage));
export const LandmarksPage = onDemand(() => import('./components/LandmarksPage').then((m) => m.LandmarksPage));
export const LeaderboardPage = onDemand(() => import('./components/LeaderboardPage').then((m) => m.LeaderboardPage));
export const ModePage = onDemand(() => import('./components/ModePage').then((m) => m.ModePage));
export const NeighboursPage = onDemand(() => import('./components/NeighboursPage').then((m) => m.NeighboursPage));
export const OutlinePage = onDemand(() => import('./components/OutlinePage').then((m) => m.OutlinePage));
export const OwnerPage = onDemand(() => import('./components/OwnerPage').then((m) => m.OwnerPage));
export const ProfilePage = onDemand(() => import('./components/ProfilePage').then((m) => m.ProfilePage));
export const QuizzesPage = onDemand(() => import('./components/QuizzesPage').then((m) => m.QuizzesPage));
export const RankedPage = onDemand(() => import('./components/RankedPage').then((m) => m.RankedPage));
export const RoutePage = onDemand(() => import('./components/RoutePage').then((m) => m.RoutePage));
export const SamePage = onDemand(() => import('./components/SamePage').then((m) => m.SamePage));
export const StatsPage = onDemand(() => import('./components/StatsPage').then((m) => m.StatsPage));
export const WarmerPage = onDemand(() => import('./components/WarmerPage').then((m) => m.WarmerPage));
export const WhoPage = onDemand(() => import('./components/WhoPage').then((m) => m.WhoPage));

/** The first part of the address of each page, see screen() in App.tsx. */
const PAGES: Record<string, Preloaded> = {
  account: AccountPage, anthems: AnthemPage, badges: BadgesPage, capitals: CapitalsPage, countries: ModePage, daily: DailyPage,
  duel: DuelLobby, europe: ModePage, flags: FlagPage, friend: FriendsPage, friends: FriendsPage, help: HelpPage, invite: DuelLobby,
  join: DuelLobby, leaderboards: LeaderboardPage, neighbours: NeighboursPage, outlines: OutlinePage, play: ChallengePage,
  quizzes: QuizzesPage, ranked: RankedPage, route: RoutePage, same: SamePage, satellite: ModePage, stats: StatsPage,
  streaks: ModePage, u: ProfilePage, walks: ModePage, warmer: WarmerPage, whoami: WhoPage, world: ModePage,
};

/** Fetches the page of an address. When that fails, the page tries again and reports it. */
export function preloadPage(name: string): void {
  if (Object.hasOwn(PAGES, name)) PAGES[name].preload().catch(() => {});
}

/**
 * Fetches the other pages ahead. A tab that stays open while a new version of the site
 * goes live could not fetch them later. The owner's page is left out.
 */
export function preloadPages(): void {
  for (const page of new Set<Preloaded>([GameScreen, FinalResults, DuelScreen, ...Object.values(PAGES)])) page.preload().catch(() => {});
}
