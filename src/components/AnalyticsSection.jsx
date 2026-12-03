// src/components/AnalyticsSection.jsx
import { useEffect, useMemo, useState } from "react";
import { REPEAT_FREQUENCY } from "../constants/taskConstants";
import { calculateTaskStats } from "../utils/taskStats";
import { DonutChart } from "./DonutChart";
import { HistoricalEffectivenessSection } from "./HistoricalEffectivenessSection";

const TIMEFRAME_OPTIONS = [
    { id: "today", label: "Today" },
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
    { id: "all", label: "All Time" },
];

const INITIAL_HABITS_LIMIT = 5;

const CATEGORY_COLORS = [
    "#38bdf8", // sky-400
    "#34d399", // emerald-400
    "#a78bfa", // violet-400
    "#fbbf24", // amber-400
    "#f472b6", // pink-400
    "#2dd4bf", // teal-400
    "#fb923c", // orange-400
];

function getPriorityColor(priority) {
    const normalized = String(priority || "").toLowerCase();
    if (normalized === "mandatory" || normalized === "urgent") {
        return "#f43f5e"; // rose-500
    }
    if (normalized === "high") {
        return "#fb923c"; // orange-400
    }
    if (normalized === "low" || normalized === "optional") {
        return "#38bdf8"; // sky-400
    }
    return "#fbbf24"; // amber-400 para medium
}

export function AnalyticsSection({
    tasks,
    logs,
    onClearLogs,
    onToggleLogForDate,
}) {
    const [timeframe, setTimeframe] = useState("week");
    const [onlyDailyHabits, setOnlyDailyHabits] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [selectedPriority, setSelectedPriority] = useState("all");
    const [showAllHabits, setShowAllHabits] = useState(false);
    const [confirmingClear, setConfirmingClear] = useState(false);
    const [isClearing, setIsClearing] = useState(false);

    const stats = useMemo(
        () => calculateTaskStats(tasks, logs, timeframe),
        [tasks, logs, timeframe],
    );

    const hasLogs = Array.isArray(logs) && logs.length > 0;

    useEffect(() => {
        if (!confirmingClear) return;

        function handleKeyDown(e) {
            if (e.key === "Escape") {
                e.preventDefault();
                setConfirmingClear(false);
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [confirmingClear]);

    useEffect(() => {
        setShowAllHabits(false);
    }, [timeframe, onlyDailyHabits, selectedCategory, selectedPriority]);

    const baseHabits = useMemo(() => {
        return onlyDailyHabits
            ? stats.habitConsistency.filter(
                  (habit) => habit.repeat === REPEAT_FREQUENCY.DAILY,
              )
            : stats.habitConsistency;
    }, [stats.habitConsistency, onlyDailyHabits]);

    const availableCategories = useMemo(() => {
        const set = new Set(
            baseHabits.map((habit) => habit.category).filter(Boolean),
        );
        return Array.from(set);
    }, [baseHabits]);

    const availablePriorities = useMemo(() => {
        const set = new Set(
            baseHabits.map((habit) => habit.priority).filter(Boolean),
        );
        return Array.from(set);
    }, [baseHabits]);

    const activeCategory =
        selectedCategory !== "all" &&
        availableCategories.includes(selectedCategory)
            ? selectedCategory
            : "all";

    const activePriority =
        selectedPriority !== "all" &&
        availablePriorities.includes(selectedPriority)
            ? selectedPriority
            : "all";

    const filteredHabits = useMemo(() => {
        return baseHabits.filter((habit) => {
            const matchesCategory =
                activeCategory === "all" || habit.category === activeCategory;
            const matchesPriority =
                activePriority === "all" || habit.priority === activePriority;
            return matchesCategory && matchesPriority;
        });
    }, [baseHabits, activeCategory, activePriority]);

    const hasActiveHabitFilters =
        activeCategory !== "all" || activePriority !== "all";

    const visibleHabits = showAllHabits
        ? filteredHabits
        : filteredHabits.slice(0, INITIAL_HABITS_LIMIT);

    const hiddenHabitsCount = Math.max(
        0,
        filteredHabits.length - visibleHabits.length,
    );

    const priorityDonutItems = useMemo(
        () =>
            stats.priorityBreakdown.map((item) => ({
                key: item.key,
                label: item.key,
                value: item.total,
                color: getPriorityColor(item.key),
            })),
        [stats.priorityBreakdown],
    );

    const categoryDonutItems = useMemo(
        () =>
            stats.categoryBreakdown.map((item, idx) => ({
                key: item.key,
                label: item.key,
                value: item.total,
                color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
            })),
        [stats.categoryBreakdown],
    );

    async function handleConfirmClear() {
        if (!onClearLogs || !hasLogs) {
            setConfirmingClear(false);
            return;
        }

        setIsClearing(true);
        try {
            await onClearLogs();
            setConfirmingClear(false);
        } finally {
            setIsClearing(false);
        }
    }

    function handleResetHabitFilters() {
        setSelectedCategory("all");
        setSelectedPriority("all");
        setShowAllHabits(false);
    }

    return (
        <section
            aria-labelledby="analytics-heading"
            className="border-t border-white/10 pt-8 space-y-6"
        >
            {/* Header + Timeframe + Clear History */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div>
                    <h2
                        id="analytics-heading"
                        className="text-lg font-semibold tracking-tight text-zinc-100"
                    >
                        Analytics
                    </h2>
                    <p className="text-xs text-zinc-400">
                        Task progress, distribution, and daily habit consistency
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div
                        role="group"
                        aria-label="Filter analytics by timeframe"
                        className="inline-flex rounded-xl bg-black/35 border border-white/10 p-1"
                    >
                        {TIMEFRAME_OPTIONS.map((option) => {
                            const isActive = timeframe === option.id;
                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => setTimeframe(option.id)}
                                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                                        isActive
                                            ? "bg-white text-zinc-950"
                                            : "text-zinc-400 hover:text-zinc-100"
                                    }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>

                    {onClearLogs &&
                        (!confirmingClear ? (
                            <button
                                type="button"
                                disabled={!hasLogs || isClearing}
                                onClick={() => setConfirmingClear(true)}
                                className="px-3 py-1.5 rounded-xl text-xs font-medium border border-rose-400/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                            >
                                Clear History
                            </button>
                        ) : (
                            <div className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 border border-rose-400/30 p-1">
                                <button
                                    type="button"
                                    disabled={isClearing}
                                    onClick={() => setConfirmingClear(false)}
                                    className="px-2.5 py-1 text-xs font-medium rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={isClearing}
                                    onClick={handleConfirmClear}
                                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-500 text-white hover:bg-rose-400 disabled:opacity-50 transition-colors cursor-pointer"
                                >
                                    {isClearing ? "Clearing..." : "Confirm"}
                                </button>
                            </div>
                        ))}
                </div>
            </div>

            {/* 1. Current Task Snapshot */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Today&apos;s Snapshot
                    </span>
                    <span className="text-[11px] text-zinc-500">
                        Available tasks today
                    </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="glass-surface rounded-2xl p-4 border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                            Total Tasks
                        </p>
                        <p className="text-2xl font-semibold mt-1 text-zinc-100">
                            {stats.total}
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">
                            Available today
                        </p>
                    </div>

                    <div className="glass-surface rounded-2xl p-4 border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                            Completed
                        </p>
                        <p className="text-2xl font-semibold mt-1 text-emerald-400">
                            {stats.completed}
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">Done today</p>
                    </div>

                    <div className="glass-surface rounded-2xl p-4 border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                            Remaining
                        </p>
                        <p className="text-2xl font-semibold mt-1 text-amber-400">
                            {stats.pending}
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">
                            Left for today
                        </p>
                    </div>

                    <div className="glass-surface rounded-2xl p-4 border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                            Completion Rate
                        </p>
                        <p className="text-2xl font-semibold mt-1 text-zinc-100">
                            {stats.completionRate}%
                        </p>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                                className="h-full bg-emerald-400 transition-all duration-300"
                                style={{ width: `${stats.completionRate}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Habit Compliance (Done vs Missed) with Category & Priority Filters */}
            <div className="glass-surface rounded-2xl p-4 sm:p-5 border border-white/10 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                            {onlyDailyHabits
                                ? "Daily Habits Compliance"
                                : "Recurring Habits Compliance"}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                            Showing {visibleHabits.length} of{" "}
                            {filteredHabits.length} matching habits
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <label
                            className="sr-only"
                            htmlFor="habit-category-filter"
                        >
                            Filter habits by category
                        </label>
                        <select
                            id="habit-category-filter"
                            value={activeCategory}
                            onChange={(e) =>
                                setSelectedCategory(e.target.value)
                            }
                            className="px-2.5 py-1.5 rounded-xl text-xs bg-zinc-950/80 border border-white/10 text-zinc-200 focus:outline-none focus:border-white/25 cursor-pointer"
                        >
                            <option value="all">All categories</option>
                            {availableCategories.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>

                        <label
                            className="sr-only"
                            htmlFor="habit-priority-filter"
                        >
                            Filter habits by priority
                        </label>
                        <select
                            id="habit-priority-filter"
                            value={activePriority}
                            onChange={(e) =>
                                setSelectedPriority(e.target.value)
                            }
                            className="px-2.5 py-1.5 rounded-xl text-xs bg-zinc-950/80 border border-white/10 text-zinc-200 focus:outline-none focus:border-white/25 capitalize cursor-pointer"
                        >
                            <option value="all">All priorities</option>
                            {availablePriorities.map((priority) => (
                                <option key={priority} value={priority}>
                                    {priority}
                                </option>
                            ))}
                        </select>

                        {hasActiveHabitFilters && (
                            <button
                                type="button"
                                onClick={handleResetHabitFilters}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-100 bg-white/3 hover:bg-white/8 border border-white/10 transition-colors cursor-pointer"
                            >
                                Reset
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => setOnlyDailyHabits((prev) => !prev)}
                            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white/6 hover:bg-white/10 border border-white/10 text-zinc-200 transition-colors cursor-pointer"
                        >
                            {onlyDailyHabits
                                ? "Show all frequencies"
                                : "Daily only"}
                        </button>
                    </div>
                </div>

                {filteredHabits.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                        <p className="text-sm text-zinc-400">
                            {hasActiveHabitFilters
                                ? "No habits match the selected category or priority filter."
                                : onlyDailyHabits
                                  ? "No daily habits yet. Create a task with Repeat set to Daily to track it here."
                                  : "No recurring habits found for this view."}
                        </p>
                        {hasActiveHabitFilters && (
                            <button
                                type="button"
                                onClick={handleResetHabitFilters}
                                className="px-3 py-1 rounded-lg text-xs font-medium bg-white/10 text-zinc-200 hover:bg-white/15 transition-colors cursor-pointer"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <ul className="divide-y divide-white/10">
                            {visibleHabits.map((habit) => {
                                const doneCount = habit.completedPeriods;
                                const missedCount = habit.missedPeriods;
                                const totalPeriods = habit.eligiblePeriods;

                                return (
                                    <li
                                        key={habit.taskId}
                                        className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                    >
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="text-sm font-medium text-zinc-100 truncate">
                                                    {habit.title}
                                                </p>
                                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/6 border border-white/10 text-zinc-300 capitalize shrink-0">
                                                    {habit.repeat}
                                                </span>
                                                {habit.category && (
                                                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/4 border border-white/8 text-zinc-400 shrink-0">
                                                        {habit.category}
                                                    </span>
                                                )}
                                                {habit.priority && (
                                                    <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-white/4 border border-white/8 text-zinc-400 capitalize shrink-0">
                                                        <span
                                                            aria-hidden="true"
                                                            className="h-1.5 w-1.5 rounded-full"
                                                            style={{
                                                                backgroundColor:
                                                                    getPriorityColor(
                                                                        habit.priority,
                                                                    ),
                                                            }}
                                                        />
                                                        {habit.priority}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3 text-xs">
                                                <span className="text-emerald-400 font-medium">
                                                    ✓ {doneCount} done
                                                </span>
                                                <span className="text-rose-300/90">
                                                    ✕ {missedCount} missed
                                                </span>
                                                <span className="text-zinc-500">
                                                    of {totalPeriods}{" "}
                                                    {habit.repeat ===
                                                    REPEAT_FREQUENCY.DAILY
                                                        ? totalPeriods === 1
                                                            ? "day"
                                                            : "days"
                                                        : habit.repeat ===
                                                            REPEAT_FREQUENCY.WEEKLY
                                                          ? totalPeriods === 1
                                                              ? "week"
                                                              : "weeks"
                                                          : totalPeriods === 1
                                                            ? "month"
                                                            : "months"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                                <div
                                                    className="h-full bg-emerald-400 transition-all duration-300"
                                                    style={{
                                                        width: `${habit.completionRate}%`,
                                                    }}
                                                />
                                            </div>
                                            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 text-zinc-100 min-w-13 text-center">
                                                {habit.completionRate}%
                                            </span>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        {filteredHabits.length > INITIAL_HABITS_LIMIT && (
                            <div className="pt-2 flex items-center justify-between border-t border-white/6">
                                <span className="text-xs text-zinc-500">
                                    {showAllHabits
                                        ? `All ${filteredHabits.length} habits displayed`
                                        : `${hiddenHabitsCount} more habits hidden`}
                                </span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowAllHabits((prev) => !prev)
                                    }
                                    className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white/6 hover:bg-white/10 border border-white/10 text-zinc-200 transition-colors cursor-pointer"
                                >
                                    {showAllHabits
                                        ? "Show less"
                                        : `Show all (${filteredHabits.length})`}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* 3. Distribution Donuts (Priority & Category) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <DonutChart
                    title="Tasks by Priority"
                    subtitle="Share of current tasks across priority levels"
                    items={priorityDonutItems}
                    centerLabel="Tasks"
                />

                <DonutChart
                    title="Tasks by Category"
                    subtitle="Share of current tasks across categories"
                    items={categoryDonutItems}
                    centerLabel="Tasks"
                />
            </div>

            {/* 4. Today's Completion Rate by Priority OR Historical Effectiveness */}
            {timeframe === "today" ? (
                <div className="glass-surface rounded-2xl p-4 sm:p-5 border border-white/10 space-y-4">
                    <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                            Completion Rate by Priority
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                            Percentage of today&apos;s tasks finished within
                            each priority level
                        </p>
                    </div>

                    {stats.total === 0 ? (
                        <p className="text-sm text-zinc-400 py-4 text-center">
                            Add tasks to see completion rates by priority.
                        </p>
                    ) : (
                        <div className="space-y-3.5">
                            {stats.priorityBreakdown.map((item) => {
                                const color = getPriorityColor(item.key);
                                const hasTasks = item.total > 0;

                                return (
                                    <div key={item.key} className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="inline-flex items-center gap-2 font-medium text-zinc-200 capitalize">
                                                <span
                                                    aria-hidden="true"
                                                    className="h-2 w-2 rounded-full"
                                                    style={{
                                                        backgroundColor: color,
                                                    }}
                                                />
                                                {item.key}
                                            </span>

                                            <span className="font-mono text-zinc-300">
                                                {hasTasks ? (
                                                    <>
                                                        <span className="text-zinc-400 mr-2">
                                                            {item.completed}/
                                                            {item.total} done
                                                        </span>
                                                        <span className="text-zinc-100 font-semibold">
                                                            {
                                                                item.completionRate
                                                            }
                                                            %
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="text-zinc-500">
                                                        No tasks
                                                    </span>
                                                )}
                                            </span>
                                        </div>

                                        <div className="h-2 w-full rounded-full bg-white/8 overflow-hidden">
                                            <div
                                                className="h-full rounded-full transition-all duration-300"
                                                style={{
                                                    width: hasTasks
                                                        ? `${item.completionRate}%`
                                                        : "0%",
                                                    backgroundColor: color,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : (
                <HistoricalEffectivenessSection
                    tasks={tasks}
                    logs={logs}
                    timeframe={timeframe}
                    onToggleLogForDate={onToggleLogForDate}
                />
            )}
        </section>
    );
}
