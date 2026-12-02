// src/components/StatsOverview.jsx
export function StatsOverview({ total, completed, completionRate }) {
    const safeRate = Math.max(0, Math.min(100, Number(completionRate) || 0));
    const radius = 22;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (safeRate / 100) * circumference;

    return (
        <section
            aria-label="Task statistics"
            className="glass-surface rounded-2xl px-6 py-4 flex items-center gap-6 shrink-0"
        >
            <div className="flex items-center gap-5">
                <div>
                    <span className="text-zinc-400 block text-[11px] font-medium uppercase tracking-wider">
                        Total
                    </span>
                    <span className="font-semibold tabular-nums text-xl text-white">
                        {total}
                    </span>
                </div>

                <div className="h-9 w-px bg-white/10" aria-hidden="true" />

                <div>
                    <span className="text-zinc-400 block text-[11px] font-medium uppercase tracking-wider">
                        Done
                    </span>
                    <span className="font-semibold tabular-nums text-xl text-emerald-400">
                        {completed}
                    </span>
                </div>
            </div>

            {/* Anillo SVG amplio y limpio (sin drop-shadow en circle para evitar el cuadrado) */}
            <div className="relative h-14 w-14 flex items-center justify-center">
                <svg
                    className="h-14 w-14 -rotate-90"
                    viewBox="0 0 54 54"
                    aria-hidden="true"
                >
                    <circle
                        cx="27"
                        cy="27"
                        r={radius}
                        fill="none"
                        stroke="rgba(255,255,255,0.09)"
                        strokeWidth="3.5"
                    />
                    <circle
                        cx="27"
                        cy="27"
                        r={radius}
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="3.5"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className="transition-all duration-500"
                    />
                </svg>
                <span className="absolute text-xs font-bold tabular-nums text-white">
                    {safeRate}%
                </span>
            </div>
        </section>
    );
}
