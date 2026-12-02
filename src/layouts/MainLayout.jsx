// src/layouts/MainLayout.jsx
import { NavLink, Outlet } from "react-router-dom";

const navLinkClass = ({ isActive }) =>
    `px-4 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
        isActive
            ? "bg-white/[0.14] text-white border border-white/20 shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
            : "text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent"
    }`;

export function MainLayout() {
    return (
        <div className="glass-backdrop relative min-h-screen text-slate-100 px-4 sm:px-8 py-10">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed -top-24 left-1/4 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none fixed top-40 right-1/5 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
            />

            <div className="relative max-w-4xl mx-auto space-y-8">
                <header className="glass-surface rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div
                            aria-hidden="true"
                            className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-400/25 to-emerald-400/20 border border-white/15 shadow-[0_0_20px_rgba(99,102,241,0.25)] flex items-center justify-center text-xs font-bold tracking-tight text-white"
                        >
                            S/
                        </div>
                        <div>
                            <h1 className="text-base font-semibold tracking-tight text-white">
                                SoloLife OS
                            </h1>
                            <p className="text-xs text-slate-400">
                                Daily execution &amp; habit telemetry
                            </p>
                        </div>
                    </div>

                    <nav
                        aria-label="Primary navigation"
                        className="inline-flex items-center gap-1 bg-black/35 border border-white/10 rounded-xl p-1 self-start sm:self-auto"
                    >
                        <NavLink to="/" end className={navLinkClass}>
                            Tasks
                        </NavLink>
                        <NavLink to="/analytics" className={navLinkClass}>
                            Analytics
                        </NavLink>
                    </nav>
                </header>

                <main>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
