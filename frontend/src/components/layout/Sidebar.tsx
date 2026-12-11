import { ChevronLeft, ChevronRight, Satellite, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { NAV_ITEMS, NAV_SECTIONS } from '../../config/navigation';

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarWidthClass = collapsed ? 'lg:w-[76px]' : 'lg:w-[260px]';

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#070B14]/75 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#0B1120] border-r border-slate-400/12 transition-[width,transform] duration-200 ease-out w-[260px] ${sidebarWidthClass} ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-400/12 shrink-0">
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-3 min-w-0 group"
          >
            <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-[#22D3EE]/20 to-[#3B82F6]/20 border border-[#22D3EE]/35 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.16)]">
              <Satellite className="h-4.5 w-4.5 text-[#22D3EE] transition-transform duration-200 group-hover:scale-105" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-[var(--sq-font-display)] text-sm font-bold text-slate-50 tracking-tight truncate">
                    SatQuery AI
                  </span>
                  <span className="rounded bg-[#22D3EE]/12 border border-[#22D3EE]/25 px-1.5 py-0.2 text-[9px] font-mono font-semibold text-[#22D3EE]">
                    SIH26167
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Space Intelligence Shell
                </p>
              </div>
            )}
          </NavLink>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:inline-flex items-center justify-center h-7 w-7 rounded-lg border border-slate-400/15 bg-[#111B2D] text-slate-400 hover:text-[#22D3EE] hover:border-[#22D3EE]/35 transition-colors cursor-pointer ${
              collapsed ? 'mx-auto' : ''
            }`}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_SECTIONS.map((section) => {
            const sectionItems = NAV_ITEMS.filter(
              (item) => item.section === section
            );

            return (
              <div key={section} className="space-y-1">
                {!collapsed ? (
                  <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {section}
                  </div>
                ) : (
                  <div
                    className="mx-auto my-2 h-px w-6 bg-slate-700/60"
                    aria-hidden="true"
                  />
                )}

                {sectionItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      end={item.path === '/'}
                      onClick={onCloseMobile}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 group ${
                          collapsed ? 'justify-center px-0' : ''
                        } ${
                          isActive
                            ? 'bg-[#22D3EE]/10 text-slate-50 border border-[#22D3EE]/28 shadow-[0_0_18px_-6px_rgba(34,211,238,0.28)]'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-[#111B2D]/80 border border-transparent'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#22D3EE] shadow-[0_0_10px_#22D3EE]"
                              aria-hidden="true"
                            />
                          )}
                          <Icon
                            className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                              isActive
                                ? 'text-[#22D3EE]'
                                : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          />
                          {!collapsed && (
                            <span className="truncate flex-1">{item.label}</span>
                          )}
                          {!collapsed && item.availability === 'ready' && item.id === 'image-analysis' && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0"
                              title="YOLO11 Classifier Ready"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer Telemetry Pill */}
        <div className="p-3 border-t border-slate-400/12 shrink-0">
          {collapsed ? (
            <div
              className="mx-auto h-9 w-9 rounded-lg bg-[#111B2D] border border-slate-400/12 flex items-center justify-center"
              title="Dark Space Intelligence UI"
            >
              <span className="h-2 w-2 rounded-full bg-[#22D3EE] sq-animate-pulse-ring" />
            </div>
          ) : (
            <div className="rounded-xl bg-[#111B2D]/85 border border-slate-400/12 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-200 truncate">
                  Dark Space Intelligence
                </p>
                <p className="text-[10px] font-mono text-slate-500 truncate">
                  Dual-API Shell v1.0
                </p>
              </div>
              <span className="h-2 w-2 rounded-full bg-[#22D3EE] shrink-0 sq-animate-pulse-ring" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
