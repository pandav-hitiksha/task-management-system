import {
  Activity,
  Calendar,
  CheckSquare,
  Clock,
  Flag,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { BrandMark } from '../../components/ui';
import { PRESET_AVATARS } from '../../constants/enums';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'My Tasks', icon: CheckSquare, active: false },
  { label: 'Calendar', icon: Calendar, active: false },
  { label: 'Time Logs', icon: Clock, active: false },
  { label: 'Activity', icon: Activity, active: false },
  { label: 'Team', icon: Users, active: false },
];

const PREVIEW_BOARDS = [
  { name: 'Cadence Web', color: '#0F766E', tasks: 12 },
  { name: 'Mobile v2.0', color: '#0EA5E9', tasks: 7 },
  { name: 'Design System', color: '#8B5CF6', tasks: 5 },
];

const MINI_CARDS = [
  {
    col: 'In Progress',
    count: 3,
    priority: 'HIGH PRIORITY',
    pClass: 'bg-orange-50 text-orange-700 border-orange-200',
    title: 'Optimize API crypto',
    avatars: [PRESET_AVATARS[0].url, PRESET_AVATARS[3].url],
    due: 'Dec 26',
    time: '1h 42m',
  },
  {
    col: 'In Review',
    count: 4,
    priority: 'MEDIUM',
    pClass: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Granular RBAC audit',
    avatars: [PRESET_AVATARS[2].url, PRESET_AVATARS[4].url],
    due: 'Dec 28',
    time: 'Live',
  },
];

// Authentic mini-preview matching the actual Cadence workspace UI.
export function AuthPreviewMockup() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none w-full max-w-[600px] overflow-hidden rounded-2xl border border-white/75 bg-white text-slate-900 shadow-[0_28px_70px_-18px_rgba(4,47,46,0.58)]"
    >
      <div className="flex">
        {/* Mini Cadence Sidebar */}
        <aside className="w-[136px] shrink-0 border-r border-slate-100 bg-[#F8FAFA] p-3 space-y-3">
          <BrandMark size="sm" tone="dark" />

          <div className="space-y-0.5 text-[9.5px] font-medium text-slate-500">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={
                    item.active
                      ? 'flex items-center gap-1.5 rounded-md bg-[#CCFBF1]/85 px-2 py-1 text-[#0F766E] font-semibold'
                      : 'flex items-center gap-1.5 rounded-md px-2 py-1'
                  }
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  {item.label}
                </div>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-slate-200/70 pt-2.5">
            <p className="px-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">
              My Boards
            </p>
            {PREVIEW_BOARDS.map((b) => (
              <div
                key={b.name}
                className="flex items-center justify-between gap-1 rounded px-1 py-0.5 text-[8.5px] text-slate-600"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: b.color }}
                  />
                  <span className="truncate">{b.name}</span>
                </span>
                <span className="text-[8px] text-slate-400 tabular-nums">{b.tasks}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Mini Cadence Main Workspace */}
        <div className="flex-1 min-w-0 bg-[#F4F7F7]">
          {/* Mini Top Bar with Live Timer + Avatar Dot */}
          <div className="flex h-10 items-center justify-between border-b border-slate-200/70 bg-white px-3.5">
            <span className="text-[10.5px] font-bold text-slate-800">
              Cadence Web Platform
            </span>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[8px] font-mono font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                00:18:47
              </span>
              <div className="relative">
                <img
                  src={PRESET_AVATARS[0].url}
                  alt=""
                  className="h-5 w-5 rounded-full object-cover ring-1 ring-slate-200"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white" />
              </div>
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Compact KPI row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                <p className="text-[8px] text-slate-400 font-medium">Total Tasks</p>
                <p className="text-base font-bold text-slate-900 tabular-nums leading-tight">29</p>
                <p className="text-[7.5px] text-[#0F766E] font-medium">4 active boards</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                <p className="text-[8px] text-slate-400 font-medium">Completed</p>
                <p className="text-base font-bold text-[#0F766E] tabular-nums leading-tight">14</p>
                <p className="text-[7.5px] text-slate-400">48% velocity</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                <p className="text-[8px] text-slate-400 font-medium">Team Online</p>
                <div className="mt-1 flex -space-x-1.5">
                  {PRESET_AVATARS.slice(0, 4).map((av) => (
                    <img
                      key={av.url}
                      src={av.url}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover ring-2 ring-white"
                    />
                  ))}
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#CCFBF1] text-[7.5px] font-bold text-[#0F766E] ring-2 ring-white">
                    +6
                  </span>
                </div>
              </div>
            </div>

            {/* Real notched-style mini task columns */}
            <div className="grid grid-cols-2 gap-2.5">
              {MINI_CARDS.map((card) => (
                <div
                  key={card.col}
                  className="rounded-xl border border-slate-200/70 bg-[#EEF3F3]/80 p-2 space-y-2"
                >
                  <div className="flex items-center gap-1.5 px-0.5">
                    <span className="text-[9px] font-bold text-slate-800">{card.col}</span>
                    <span className="rounded bg-white px-1 py-0 text-[8px] font-semibold text-slate-500 border border-slate-200">
                      {card.count}
                    </span>
                  </div>

                  <div className="space-y-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-t-lg border-t border-l border-r px-2 py-0.5 text-[7px] font-bold tracking-wider ${card.pClass}`}
                    >
                      <Flag className="h-2 w-2" />
                      {card.priority}
                    </span>
                    <div className="rounded-b-xl rounded-tr-xl border border-slate-200 bg-white p-2.5 space-y-2 shadow-sm">
                      <p className="text-[10px] font-semibold text-slate-900 truncate">
                        {card.title}
                      </p>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex -space-x-1">
                          {card.avatars.map((src) => (
                            <img
                              key={src}
                              src={src}
                              alt=""
                              className="h-4 w-4 rounded-full object-cover ring-1 ring-white"
                            />
                          ))}
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[7.5px] font-semibold ${
                            card.time === 'Live'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {card.time}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 text-[7.5px] text-slate-400">
                        <span>Due {card.due}</span>
                        <span className="text-[#0F766E] font-medium">Active</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
