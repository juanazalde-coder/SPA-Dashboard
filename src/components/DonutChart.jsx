// src/components/DonutChart.jsx
import { useState } from "react";

export function DonutChart({
    title,
    subtitle,
    items = [],
    centerLabel = "Total",
    emptyMessage = "No tasks available yet.",
}) {
    const [hoveredKey, setHoveredKey] = useState(null);

    const total = items.reduce((sum, item) => sum + (item.value || 0), 0);
    const activeItems = items.filter((item) => (item.value || 0) > 0);

    const size = 156;
    const strokeWidth = 22;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const gapLength = activeItems.length > 1 ? 3 : 0;

    let cumulativePercent = 0;
    const segments = activeItems.map((item) => {
        const fraction = total > 0 ? item.value / total : 0;
        const rawLength = fraction * circumference;
        const dashLength = Math.max(0, rawLength - gapLength);
        const dashOffset = -(cumulativePercent * circumference);
        const percent = Math.round(fraction * 100);

        cumulativePercent += fraction;

        return {
            ...item,
            percent,
            dashLength,
            dashOffset,
        };
    });

    const hoveredSegment =
        segments.find((seg) => seg.key === hoveredKey) || null;

    return (
        <div className="glass-surface rounded-2xl p-4 sm:p-5 border border-white/10 flex flex-col justify-start gap-4">
            <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    {title}
                </h3>
                {subtitle && (
                    <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>
                )}
            </div>

            {total === 0 ? (
                <p className="text-sm text-zinc-400 py-8 text-center">
                    {emptyMessage}
                </p>
            ) : (
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                    {/* Anillo SVG */}
                    <div className="relative shrink-0">
                        <svg
                            width={size}
                            height={size}
                            viewBox={`0 0 ${size} ${size}`}
                            role="img"
                            aria-label={`${title}: ${total} total`}
                            className="-rotate-90 overflow-visible"
                        >
                            {/* Pista base */}
                            <circle
                                cx={size / 2}
                                cy={size / 2}
                                r={radius}
                                fill="none"
                                stroke="rgba(255,255,255,0.08)"
                                strokeWidth={strokeWidth}
                            />

                            {segments.map((seg) => {
                                const isDimmed =
                                    hoveredKey !== null &&
                                    hoveredKey !== seg.key;
                                return (
                                    <circle
                                        key={seg.key}
                                        cx={size / 2}
                                        cy={size / 2}
                                        r={radius}
                                        fill="none"
                                        stroke={seg.color}
                                        strokeWidth={
                                            hoveredKey === seg.key
                                                ? strokeWidth + 3
                                                : strokeWidth
                                        }
                                        strokeDasharray={`${seg.dashLength} ${circumference}`}
                                        strokeDashoffset={seg.dashOffset}
                                        strokeLinecap="butt"
                                        onMouseEnter={() =>
                                            setHoveredKey(seg.key)
                                        }
                                        onMouseLeave={() => setHoveredKey(null)}
                                        style={{
                                            opacity: isDimmed ? 0.35 : 1,
                                            transition:
                                                "opacity 180ms ease, stroke-width 180ms ease",
                                        }}
                                        className="cursor-pointer"
                                    />
                                );
                            })}
                        </svg>

                        {/* Texto central */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                            <span className="text-xl font-semibold text-zinc-100 leading-none">
                                {hoveredSegment ? hoveredSegment.value : total}
                            </span>
                            <span className="text-[11px] text-zinc-400 mt-1 truncate max-w-22 capitalize">
                                {hoveredSegment
                                    ? `${hoveredSegment.label} (${hoveredSegment.percent}%)`
                                    : centerLabel}
                            </span>
                        </div>
                    </div>

                    {/* Leyenda */}
                    <ul className="w-full space-y-2 text-xs">
                        {items.map((item) => {
                            const percent =
                                total > 0
                                    ? Math.round((item.value / total) * 100)
                                    : 0;
                            const isActive = hoveredKey === item.key;

                            return (
                                <li key={item.key}>
                                    <button
                                        type="button"
                                        onMouseEnter={() =>
                                            setHoveredKey(item.key)
                                        }
                                        onMouseLeave={() => setHoveredKey(null)}
                                        onFocus={() => setHoveredKey(item.key)}
                                        onBlur={() => setHoveredKey(null)}
                                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                                            isActive
                                                ? "bg-white/9 border-white/20"
                                                : "bg-white/3 border-white/6 hover:bg-white/7"
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-2 min-w-0">
                                            <span
                                                aria-hidden="true"
                                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                                style={{
                                                    backgroundColor: item.color,
                                                }}
                                            />
                                            <span className="text-zinc-200 capitalize truncate">
                                                {item.label}
                                            </span>
                                        </span>

                                        <span className="font-mono text-zinc-300 shrink-0">
                                            {item.value}{" "}
                                            <span className="text-zinc-500">
                                                ({percent}%)
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </div>
    );
}
