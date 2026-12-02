// src/components/AnalyticsSection.jsx
import { useState } from "react";
import { REPEAT_FREQUENCY } from "../constants/taskConstants";
import { calculateTaskStats, filterLogsByTimeframe } from "../utils/taskStats";

const TIMEFRAME_OPTIONS = [
    { id: "today", label: "Today" },
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
    { id: "all", label: "All Time" },
];

const HABIT_FILTER_OPTIONS = [
    { id: "all", label: "All" },
    { id: REPEAT_FREQUENCY.DAILY, label: "Daily" },
    { id: REPEAT_FREQUENCY.WEEKLY, label: "Weekly" },
    { id: REPEAT_FREQUENCY.MONTHLY, label: "Monthly" },
];

export function AnalyticsSection({ tasks, logs }) {
    const [timeframe, setTimeframe] = useState("all");
    const [habitFilter, setHabitFilter] = useState("all");

    const stats = calculateTaskStats(tasks, logs, timeframe);
    const filteredLogs = filterLogsByTimeframe(logs, timeframe);

    const visibleHabits =
        habitFilter === "all"
            ? stats.habitConsistency
            : stats.habitConsistency.filter(
                  (habit) => habit.repeat === habitFilter,
              );

    const categoryEntries = Object.entries(stats.history.byCategory);
    const maxCategoryCount = Math.max(
        1,
        ...categoryEntries.map(([, count]) => count),
    );

    const priorityEntries = Object.entries(stats.history.byPriority);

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

            {/* Period Summary + Streaks */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Completions
                    </p>
                    <p className="text-2xl font-semibold mt-1 text-success">
                        {stats.history.completedCount}
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                        Avg: {stats.history.dailyAverage}/day
                    </p>
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Current Streak
                    </p>
                    <p className="text-2xl font-semibold mt-1 text-text-primary">
                        {stats.history.streaks.currentStreak}d
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                        Best: {stats.history.streaks.bestStreak}d
                    </p>
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Best Day
                    </p>
                    <p className="text-lg font-semibold mt-1 text-text-primary font-mono">
                        {stats.history.bestDay
                            ? stats.history.bestDay.dateKey
                            : "—"}
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                        {stats.history.bestDay
                            ? `${stats.history.bestDay.count} completed`
                            : "No data"}
                    </p>
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs uppercase tracking-wider text-text-secondary">
                        Active Pending
                    </p>
                    <p className="text-2xl font-semibold mt-1 text-warning">
                        {stats.pending}
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                        Recurring: {stats.recurring.recurring}
                    </p>
                </div>
            </div>

            {/* Habit Consistency (Daily / Weekly / Monthly) */}
            <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <h3 className="text-xs uppercase tracking-wider text-text-secondary">
                        Habit Consistency (Lowest Rate First)
                    </h3>

                    <div
                        role="group"
                        aria-label="Filter habits by frequency"
                        className="inline-flex rounded-md bg-canvas border border-border p-0.5 self-start sm:self-auto"
                    >
                        {HABIT_FILTER_OPTIONS.map((opt) => {
                            const active = habitFilter === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setHabitFilter(opt.id)}
                                    className={`px-2 py-0.5 text-xs rounded transition-colors cursor-pointer ${
                                        active
                                            ? "bg-accent text-accent-contrast"
                                            : "text-text-secondary hover:text-text-primary"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {visibleHabits.length === 0 ? (
                    <p className="text-sm text-text-muted py-3 text-center">
                        No recurring habits found for this filter.
                    </p>
                ) : (
                    <ul className="divide-y divide-border">
                        {visibleHabits.map((habit) => (
                            <li
                                key={habit.taskId}
                                className="py-2.5 flex items-center justify-between gap-4 text-sm"
                            >
                                <div className="min-w-0">
                                    <p className="text-text-primary font-medium truncate">
                                        {habit.title}
                                    </p>
                                    <p className="text-xs text-text-secondary">
                                        <span className="capitalize">
                                            {habit.repeat}
                                        </span>{" "}
                                        • {habit.category} • Done:{" "}
                                        {habit.completedPeriods}
                                        {habit.unitLabel} • Missed:{" "}
                                        {habit.missedPeriods}
                                        {habit.unitLabel} /{" "}
                                        {habit.eligiblePeriods}
                                        {habit.unitLabel}
                                    </p>
                                </div>

                                <span className="text-xs font-mono px-2 py-1 rounded bg-canvas border border-border text-text-primary shrink-0">
                                    {habit.completionRate}%
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Category & Priority Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                                            style={{
                                                width: `${widthPercent}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-text-secondary">
                        Completed by Priority
                    </h3>

                    <ul className="space-y-2 text-sm">
                        {priorityEntries.map(([priority, count]) => (
                            <li
                                key={priority}
                                className="flex items-center justify-between py-1 border-b border-border-subtle last:border-b-0"
                            >
                                <span className="text-text-primary capitalize">
                                    {priority}
                                </span>
                                <span className="font-mono text-xs text-text-secondary">
                                    {count}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Yearly Completed Log */}
            <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-xs uppercase tracking-wider text-text-secondary">
                        Yearly Completed Log ({stats.yearlyCompletions.length})
                    </h3>
                    <span className="text-xs text-text-muted">
                        Annual milestones
                    </span>
                </div>

                {stats.yearlyCompletions.length === 0 ? (
                    <p className="text-sm text-text-muted py-3 text-center">
                        No yearly tasks completed yet.
                    </p>
                ) : (
                    <ul className="divide-y divide-border text-sm">
                        {stats.yearlyCompletions.map((item) => (
                            <li
                                key={item.id}
                                className="py-2 flex items-center justify-between gap-4"
                            >
                                <div className="min-w-0">
                                    <p className="text-text-primary font-medium truncate">
                                        {item.title}
                                    </p>
                                    <p className="text-xs text-text-secondary">
                                        {item.category} • {item.priority}
                                        {item.isDeleted
                                            ? " • Deleted task"
                                            : ""}
                                    </p>
                                </div>

                                <div className="text-right shrink-0">
                                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-canvas border border-border text-text-primary">
                                        {item.year}
                                    </span>
                                    <p className="text-xs text-text-muted mt-0.5">
                                        {item.dateKey}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Archived / Deleted Tasks History */}
            {stats.archivedHistory.length > 0 && (
                <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-text-secondary">
                        Deleted Tasks Historical Summary (
                        {stats.archivedHistory.length})
                    </h3>

                    <ul className="divide-y divide-border text-sm">
                        {stats.archivedHistory.map((item) => (
                            <li
                                key={item.taskId}
                                className="py-2 flex items-center justify-between gap-4"
                            >
                                <div className="min-w-0">
                                    <p className="text-text-primary truncate">
                                        {item.title}
                                    </p>
                                    <p className="text-xs text-text-secondary">
                                        {item.category} • Last done:{" "}
                                        {item.lastCompletedDate || "—"}
                                    </p>
                                </div>
                                <span className="text-xs font-mono text-text-secondary shrink-0">
                                    {item.totalCompletions} total
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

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
