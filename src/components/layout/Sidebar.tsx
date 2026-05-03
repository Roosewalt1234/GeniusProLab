/**
 * Sidebar — Collapsible Icon Rail + Expandable Panel
 * Icon rail (44px) is always visible.
 * Expanded panel (130px) toggles open/closed via sidebarCollapsed setting.
 * Nav items are mode-aware (Solo vs Business).
 */
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, MessageSquare, Network, Puzzle,
  Clock, Settings as SettingsIcon, Target, LayoutList,
  Building2, DollarSign, Bot, ChevronRight, ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppModeStore } from '@/stores/app-mode';
import { useSettingsStore } from '@/stores/settings';
import logoSvg from '@/assets/logo.svg';

// ── Types ─────────────────────────────────────────────────────────────────

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  testId: string;
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

// ── Nav definitions ────────────────────────────────────────────────────────

const SOLO_NAV: NavGroup[] = [
  {
    label: '',
    items: [
      { to: '/',         icon: <LayoutDashboard size={16} />, label: 'Dashboard', testId: 'nav-dashboard' },
      { to: '/inbox',    icon: <Inbox size={16} />,           label: 'Inbox',     testId: 'nav-inbox' },
      { to: '/chat',     icon: <MessageSquare size={16} />,   label: 'Chat',      testId: 'nav-chat' },
    ],
  },
  {
    label: '',
    items: [
      { to: '/channels', icon: <Network size={16} />,  label: 'Channels', testId: 'nav-channels' },
      { to: '/skills',   icon: <Puzzle size={16} />,   label: 'Skills',   testId: 'nav-skills' },
      { to: '/cron',     icon: <Clock size={16} />,    label: 'Cron',     testId: 'nav-cron' },
    ],
  },
];

const BUSINESS_NAV: NavGroup[] = [
  {
    label: 'Command',
    items: [
      { to: '/',         icon: <LayoutDashboard size={16} />, label: 'Dashboard', testId: 'nav-dashboard' },
      { to: '/inbox',    icon: <Inbox size={16} />,           label: 'Inbox',     testId: 'nav-inbox' },
      { to: '/chat',     icon: <MessageSquare size={16} />,   label: 'Chat',      testId: 'nav-chat' },
    ],
  },
  {
    label: 'Company',
    items: [
      { to: '/goals',     icon: <Target size={16} />,      label: 'Goals',     testId: 'nav-goals' },
      { to: '/tasks',     icon: <LayoutList size={16} />,  label: 'Tasks',     testId: 'nav-tasks' },
      { to: '/org-chart', icon: <Building2 size={16} />,   label: 'Org Chart', testId: 'nav-org-chart' },
      { to: '/budget',    icon: <DollarSign size={16} />,  label: 'Budget',    testId: 'nav-budget' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/agents',   icon: <Bot size={16} />,      label: 'Agents',   testId: 'nav-agents' },
      { to: '/channels', icon: <Network size={16} />,  label: 'Channels', testId: 'nav-channels' },
      { to: '/skills',   icon: <Puzzle size={16} />,   label: 'Skills',   testId: 'nav-skills' },
      { to: '/cron',     icon: <Clock size={16} />,    label: 'Routines', testId: 'nav-cron' },
    ],
  },
];

// ── Sub-components ────────────────────────────────────────────────────────

function IconRailItem({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      data-testid={item.testId}
      title={item.label}
      className={({ isActive }) =>
        cn(
          'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
          'hover:bg-black/10 dark:hover:bg-white/10 text-muted-foreground hover:text-foreground',
          isActive && 'bg-primary/20 text-primary',
        )
      }
    >
      {item.icon}
    </NavLink>
  );
}

function PanelNavItem({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      data-testid={`panel-${item.testId}`}
      className={({ isActive }) =>
        cn(
          'flex h-6 items-center gap-2 rounded px-2 text-xs font-medium transition-colors',
          'hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground',
          isActive && 'bg-primary/10 text-primary font-semibold',
        )
      }
    >
      <span className="shrink-0">{item.icon}</span>
      <span className="truncate">{item.label}</span>
      {item.badge != null && item.badge > 0 && (
        <span className="ml-auto shrink-0 rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white">
          {item.badge}
        </span>
      )}
    </NavLink>
  );
}

// ── Main Sidebar ──────────────────────────────────────────────────────────

export function Sidebar() {
  const { isBusinessMode } = useAppModeStore();
  const { sidebarCollapsed, setSidebarCollapsed } = useSettingsStore();

  const navGroups = isBusinessMode ? BUSINESS_NAV : SOLO_NAV;
  const allItems = navGroups.flatMap((g) => g.items);

  return (
    <aside className="flex h-full shrink-0 border-r border-border bg-background">
      {/* ── Icon rail (always visible) ── */}
      <div className="flex w-11 flex-col items-center gap-1 border-r border-border px-1 py-2">
        {/* Logo */}
        <NavLink to="/" className="mb-2 flex h-7 w-7 items-center justify-center" data-testid="sidebar-logo">
          <img src={logoSvg} alt="GeniusProLabs" className="h-5 w-5" />
        </NavLink>

        <div className="my-1 h-px w-6 bg-border" />

        {/* Nav icons */}
        {navGroups.flatMap((group, gi) =>
          group.items.map((item, ii) => (
            <IconRailItem key={`${gi}-${ii}`} item={item} />
          ))
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Settings icon */}
        <IconRailItem
          item={{ to: '/settings', icon: <SettingsIcon size={16} />, label: 'Settings', testId: 'nav-settings' }}
        />

        {/* Expand/collapse toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-black/10 dark:hover:bg-white/10 hover:text-foreground transition-colors"
          title={sidebarCollapsed ? 'Collapse sidebar' : 'Expand sidebar'}
          data-testid="sidebar-toggle"
        >
          {sidebarCollapsed ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {/* ── Expanded panel (visible when sidebarCollapsed=true) ── */}
      {sidebarCollapsed && (
        <div className="flex w-32 flex-col gap-0.5 overflow-y-auto py-2 px-1.5">
          {navGroups.map((group, gi) => (
            <div key={gi}>
              {group.label && (
                <p className="px-2 pb-0.5 pt-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => (
                <PanelNavItem key={`${item.to}-${item.testId}`} item={item} />
              ))}
              {gi < navGroups.length - 1 && <div className="my-1 h-px bg-border" />}
            </div>
          ))}

          <div className="flex-1" />
          <div className="my-1 h-px bg-border" />
          <PanelNavItem
            item={{ to: '/settings', icon: <SettingsIcon size={14} />, label: 'Settings', testId: 'nav-settings-panel' }}
          />
        </div>
      )}
    </aside>
  );
}
