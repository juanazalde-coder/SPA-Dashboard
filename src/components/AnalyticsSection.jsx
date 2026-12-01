// src/components/AnalyticsSection.jsx
import { useState } from "react";
import { calculateTaskStats, filterLogsByTimeframe } from "../utils/taskStats";

const TIMEFRAME_OPTIONS = [
    { id: "today", label: "Today" },
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
    { id: "all", label: "All Time" },
];

export function AnalyticsSection({ tasks, logs }) {
    const [timeframe, setTimeframe] = useState("all");

    const stats = calculateTaskStats(tasks, logs, timeframe);
    const filteredLogs = filterLogsByTimeframe(logs, timeframe);

    const categoryEntries = Object.entries(stats.history.byCategory);
    const maxCategoryCount = Math.max(
        1,
        ...categoryEntries.map(([, count]) => count),
    );

    return (
        <section
            aria-labelledby="analytics-heading"
            className="border-t border-border pt-8 space-y-6"
        >
            {/* Header + Timeframe Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2
                        id="analytics-heading"
                        className="text-lg font-semibold tracking-tight text-text-primary"
                    >
                        Analytics &amp; Completion History
                    </h2>
                    <p className="text-xs text-text-secondary">
                        Historical metrics preserved across deleted and
                        recurring tasks
                    </p>
                </div>

                <div
                    role="group"
                    aria-label="Filter analytics by timeframe"
                    className="inline-flex rounded-lg bg-surface border border-border p-1"
                >
                    {TIMEFRAME_OPTIONS.map((option) => {
                        const isActive = timeframe === option.id;
                        return (
                            <button
                                key={option.id}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => setTimeframe(option.id)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                    isActive
                                        ? "bg-accent text-accent-contrast"
                                        : "text-text-secondary hover:text-text-primary"
                                }`}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Period Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Completions (
                        {
                            TIMEFRAME_OPTIONS.find((o) => o.id === timeframe)
                                ?.label
                        }
                        )
                    </p>
                    <p className="text-2xl font-semibold mt-1 text-success">
                        {stats.history.completedCount}
                    </p>
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Active Recurring Tasks
                    </p>
                    <p className="text-2xl font-semibold mt-1 text-text-primary">
                        {stats.recurring.recurring}
                    </p>
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Active Pending Tasks
                    </p>
                    <p className="text-2xl font-semibold mt-1 text-warning">
                        {stats.pending}
                    </p>
                </div>
            </div>

            {/* Completions by Category */}
            <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
                <h3 className="text-xs uppercase tracking-wider text-text-secondary">
                    Completed by Category
                </h3>

                <div className="space-y-2.5">
                    {categoryEntries.map(([category, count]) => {
                        const widthPercent = Math.round(
                            (count / maxCategoryCount) * 100,
                        );
                        return (
                            <div key={category} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                    <span className="text-text-primary">
                                        {category}
                                    </span>
                                    <span className="text-text-secondary font-mono">
                                        {count}
                                    </span>
                                </div>
                                <div className="h-2 w-full bg-canvas rounded-full overflow-hidden border border-border-subtle">
                                    <div
                                        className="h-full bg-success transition-all duration-300"
                                        style={{ width: `${widthPercent}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Activity Log */}
            <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-xs uppercase tracking-wider text-text-secondary">
                        Completion Log ({filteredLogs.length})
                    </h3>
                </div>

                {filteredLogs.length === 0 ? (
                    <p className="text-sm text-text-muted py-4 text-center">
                        No completed tasks recorded for this period.
                    </p>
                ) : (
                    <ul className="divide-y divide-border">
                        {filteredLogs.map((log) => {
                            const timeLabel = new Date(
                                log.completedAt,
                            ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                            });
                            return (
                                <li
                                    key={log.id}
                                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                                >
                                    <div className="min-w-0">
                                        <p className="text-text-primary font-medium truncate">
                                            {log.taskTitle}
                                        </p>
                                        <p className="text-xs text-text-secondary">
                                            {log.category} • {log.priority}
                                        </p>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <p className="text-xs font-mono text-text-primary">
                                            {log.dateKey}
                                        </p>
                                        <p className="text-xs text-text-muted">
                                            {timeLabel}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </section>
    );
}
