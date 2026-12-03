// src/components/HistoricalEffectivenessSection.jsx
import { useEffect, useMemo, useState } from "react";
import { TASK_STATUS } from "../constants/taskConstants";
import {
    buildPeriodBreakdownWithTasks,
    buildWeeklyEffectiveness,
} from "../utils/taskStats";
import { getLocalDateKey } from "../utils/taskHelpers";

const PRIORITY_COLORS = {
    Mandatory: "#f43f5e", // rose-500
    High: "#fb923c", // orange-400
    Medium: "#fbbf24", // amber-400
    Low: "#38bdf8", // sky-400
};

const CATEGORY_PALETTE = [
    "#38bdf8", // sky-400
    "#34d399", // emerald-400
    "#a78bfa", // violet-400
    "#fbbf24", // amber-400
    "#f472b6", // pink-400
    "#2dd4bf", // teal-400
    "#fb923c", // orange-400
];

function getDimensionColor(key, dimension, index = 0) {
    if (dimension === "priority") {
        return PRIORITY_COLORS[key] || "#a1a1aa";
    }
    return CATEGORY_PALETTE[index % CATEGORY_PALETTE.length];
}

function WeeklySegmentChart({
    weeklyData,
    tasks,
    logs,
    dimension,
    keys,
    selectedDayKey,
    selectedSegmentKey,
    onSelectSegment,
    onToggleLogForDate,
    todayKey,
}) {
    const [isEditingDay, setIsEditingDay] = useState(false);
    const { days, maxDayTotal, avgPerDay } = weeklyData;

    useEffect(() => {
        setIsEditingDay(false);
    }, [selectedDayKey, dimension]);

    if (!days.length || weeklyData.totalCompletions === 0) {
        return (
            <div className="rounded-xl bg-black/25 border border-white/8 px-4 py-8 text-center text-xs text-zinc-400">
                No completed tasks logged yet for this week.
            </div>
        );
    }

    const activeDay =
        days.find((d) => d.dateKey === selectedDayKey) ||
        days.find((d) => d.total > 0) ||
        days[0];

    const canEditActiveDay =
        Boolean(onToggleLogForDate) &&
        Boolean(activeDay) &&
        activeDay.dateKey <= todayKey;

    const availableSegmentsInDay = keys.filter(
        (k) =>
            (activeDay?.byKey?.[k] || 0) > 0 ||
            (activeDay?.missedByKey?.[k]?.length || 0) > 0,
    );

    const activeSegmentKey =
        selectedSegmentKey &&
        availableSegmentsInDay.includes(selectedSegmentKey)
            ? selectedSegmentKey
            : availableSegmentsInDay[0] || null;

    const activeSegmentIndex = activeSegmentKey
        ? keys.indexOf(activeSegmentKey)
        : -1;
    const activeSegmentColor = activeSegmentKey
        ? getDimensionColor(activeSegmentKey, dimension, activeSegmentIndex)
        : "#a1a1aa";
    const activeSegmentTasks = activeSegmentKey
        ? activeDay?.entriesByKey?.[activeSegmentKey] || []
        : [];
    const activeSegmentMissed = activeSegmentKey
        ? activeDay?.missedByKey?.[activeSegmentKey] || []
        : [];

    const loggedTaskIdsOnDay = useMemo(() => {
        if (!activeDay) return new Set();
        return new Set(
            (Array.isArray(logs) ? logs : [])
                .filter((l) => l?.dateKey === activeDay.dateKey && l?.taskId)
                .map((l) => l.taskId),
        );
    }, [logs, activeDay]);

    const editableTasksForDay = useMemo(() => {
        if (!activeDay || !Array.isArray(tasks)) return [];
        return tasks.filter((task) => {
            if (!task?.id) return false;
            const createdKey = task.createdAt
                ? getLocalDateKey(new Date(task.createdAt))
                : todayKey;
            if (createdKey > activeDay.dateKey) return false;
            const isCompletedOneOff =
                !task.repeat &&
                task.status === TASK_STATUS.COMPLETED &&
                !loggedTaskIdsOnDay.has(task.id);
            return !isCompletedOneOff;
        });
    }, [tasks, activeDay, todayKey, loggedTaskIdsOnDay]);

    const chartWidth = 420;
    const chartHeight = 175;
    const padTop = 22;
    const padBottom = 28;
    const padLeft = 10;
    const padRight = 10;
    const plotHeight = chartHeight - padTop - padBottom;
    const plotWidth = chartWidth - padLeft - padRight;

    const colSlotWidth = plotWidth / days.length;
    const barWidth = Math.min(34, Math.max(18, colSlotWidth * 0.54));
    const safeMax = Math.max(maxDayTotal, 1);

    const deltaLabel =
        activeDay.vsAverage > 0
            ? `+${activeDay.vsAverage} vs ${avgPerDay}/d avg`
            : activeDay.vsAverage < 0
              ? `${activeDay.vsAverage} vs ${avgPerDay}/d avg`
              : `Avg ${avgPerDay}/d`;

    return (
        <div className="space-y-3">
            <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                role="img"
                aria-label={`Weekly completions by ${dimension}. Select a bar segment to inspect its tasks.`}
                className="w-full h-auto overflow-visible"
            >
                <line
                    x1={padLeft}
                    y1={padTop + plotHeight}
                    x2={chartWidth - padRight}
                    y2={padTop + plotHeight}
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                />

                {days.map((day, idx) => {
                    const centerX =
                        padLeft + colSlotWidth * idx + colSlotWidth / 2;
                    const barX = centerX - barWidth / 2;
                    const isSelectedDay = activeDay?.dateKey === day.dateKey;
                    let currentBottomY = padTop + plotHeight;

                    return (
                        <g key={day.dateKey}>
                            {keys.map((dimKey, keyIdx) => {
                                const count = day.byKey?.[dimKey] || 0;
                                if (count <= 0) return null;

                                const segmentHeight =
                                    (count / safeMax) * plotHeight;
                                const y = currentBottomY - segmentHeight;
                                currentBottomY = y;

                                const isThisSegmentActive =
                                    isSelectedDay &&
                                    activeSegmentKey === dimKey;
                                const color = getDimensionColor(
                                    dimKey,
                                    dimension,
                                    keyIdx,
                                );

                                return (
                                    <rect
                                        key={dimKey}
                                        x={barX}
                                        y={y}
                                        width={barWidth}
                                        height={Math.max(segmentHeight, 3)}
                                        rx={2}
                                        fill={color}
                                        stroke={
                                            isThisSegmentActive
                                                ? "#ffffff"
                                                : "none"
                                        }
                                        strokeWidth={
                                            isThisSegmentActive ? 1.5 : 0
                                        }
                                        opacity={isThisSegmentActive ? 1 : 0.78}
                                        role="button"
                                        tabIndex={0}
                                        aria-pressed={isThisSegmentActive}
                                        aria-label={`${day.label} ${dimKey}: ${count} completed`}
                                        onClick={() =>
                                            onSelectSegment(day.dateKey, dimKey)
                                        }
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === "Enter" ||
                                                e.key === " "
                                            ) {
                                                e.preventDefault();
                                                onSelectSegment(
                                                    day.dateKey,
                                                    dimKey,
                                                );
                                            }
                                        }}
                                        className="cursor-pointer focus:outline-none transition-opacity"
                                    />
                                );
                            })}

                            {day.total > 0 && (
                                <text
                                    x={centerX}
                                    y={currentBottomY - 6}
                                    textAnchor="middle"
                                    fill={isSelectedDay ? "#ffffff" : "#d4d4d8"}
                                    fontSize="10"
                                    fontWeight="600"
                                >
                                    {day.total}
                                </text>
                            )}

                            <text
                                x={centerX}
                                y={chartHeight - 8}
                                textAnchor="middle"
                                fill={isSelectedDay ? "#ffffff" : "#a1a1aa"}
                                fontSize="11"
                                fontWeight={isSelectedDay ? "600" : "400"}
                            >
                                {day.label}
                            </text>
                        </g>
                    );
                })}
            </svg>

            {activeDay && (
                <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-white">
                                {activeDay.label} ({activeDay.dateKey})
                            </span>
                            {activeSegmentKey && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 border border-white/15 text-zinc-100 capitalize">
                                    <span
                                        aria-hidden="true"
                                        className="h-2 w-2 rounded-full"
                                        style={{
                                            backgroundColor: activeSegmentColor,
                                        }}
                                    />
                                    {activeSegmentKey} •{" "}
                                    <strong className="font-mono">
                                        {activeSegmentTasks.length}
                                    </strong>
                                </span>
                            )}
                            <span className="text-zinc-500 font-mono text-[11px]">
                                ({activeDay.total} day total)
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-zinc-400">
                                {deltaLabel}
                            </span>

                            {canEditActiveDay && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setIsEditingDay((prev) => !prev)
                                    }
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/6 hover:bg-white/12 border border-white/10 text-zinc-200 transition-colors cursor-pointer"
                                >
                                    {isEditingDay ? "Done editing" : "Edit day"}
                                </button>
                            )}
                        </div>
                    </div>

                    {availableSegmentsInDay.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-zinc-500 mr-1">
                                Segments:
                            </span>
                            {availableSegmentsInDay.map((segKey) => {
                                const segIdx = keys.indexOf(segKey);
                                const isCurrent = segKey === activeSegmentKey;
                                const segCount = activeDay.byKey[segKey] || 0;

                                return (
                                    <button
                                        key={segKey}
                                        type="button"
                                        aria-pressed={isCurrent}
                                        onClick={() =>
                                            onSelectSegment(
                                                activeDay.dateKey,
                                                segKey,
                                            )
                                        }
                                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] capitalize border transition-colors cursor-pointer ${
                                            isCurrent
                                                ? "bg-white/12 border-white/25 text-white font-medium"
                                                : "bg-white/3 border-white/8 text-zinc-400 hover:text-zinc-200"
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="h-1.5 w-1.5 rounded-full"
                                            style={{
                                                backgroundColor:
                                                    getDimensionColor(
                                                        segKey,
                                                        dimension,
                                                        segIdx,
                                                    ),
                                            }}
                                        />
                                        {segKey} ({segCount})
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {(activeSegmentTasks.length > 0 ||
                        activeSegmentMissed.length > 0) && (
                        <div className="space-y-2 pt-0.5">
                            {activeSegmentTasks.length > 0 && (
                                <ul className="flex flex-wrap gap-1.5">
                                    {activeSegmentTasks.map((entry) => (
                                        <li
                                            key={entry.id}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/8 border border-emerald-400/20 text-[11px] text-zinc-200"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="text-emerald-400 font-semibold"
                                            >
                                                ✓
                                            </span>
                                            <span className="truncate max-w-52">
                                                {entry.title}
                                            </span>
                                            {entry.repeat && (
                                                <span className="text-zinc-500">
                                                    {entry.repeat}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {activeSegmentMissed.length > 0 && (
                                <ul className="flex flex-wrap gap-1.5">
                                    {activeSegmentMissed.map((entry) => (
                                        <li
                                            key={entry.id}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/8 border border-rose-400/20 text-[11px] text-zinc-300"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="text-rose-400 font-semibold"
                                            >
                                                ✕
                                            </span>
                                            <span className="truncate max-w-52">
                                                {entry.title}
                                            </span>
                                            {entry.repeat && (
                                                <span className="text-zinc-500">
                                                    {entry.repeat}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {activeSegmentTasks.length === 0 &&
                        activeSegmentMissed.length === 0 && (
                            <p className="text-[11px] text-zinc-500">
                                No tasks recorded for this segment on this day.
                            </p>
                        )}

                    {isEditingDay && canEditActiveDay && (
                        <div className="pt-2.5 border-t border-white/10 space-y-2">
                            <p className="text-[11px] text-zinc-400">
                                Toggle completions for{" "}
                                <strong className="text-zinc-200">
                                    {activeDay.dateKey}
                                </strong>
                                :
                            </p>

                            {editableTasksForDay.length === 0 ? (
                                <p className="text-[11px] text-zinc-500">
                                    No eligible tasks for this date.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-1.5">
                                    {editableTasksForDay.map((task) => {
                                        const isDone = loggedTaskIdsOnDay.has(
                                            task.id,
                                        );
                                        return (
                                            <button
                                                key={task.id}
                                                type="button"
                                                aria-pressed={isDone}
                                                onClick={() =>
                                                    onToggleLogForDate(
                                                        task.id,
                                                        activeDay.dateKey,
                                                    )
                                                }
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                                                    isDone
                                                        ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200"
                                                        : "bg-white/4 border-white/10 text-zinc-400 hover:text-zinc-200"
                                                }`}
                                            >
                                                <span className="font-mono">
                                                    {isDone ? "✓" : "✕"}
                                                </span>
                                                <span className="truncate max-w-44">
                                                    {task.title}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function PeriodSideBarList({
    periodData,
    dimension,
    selectedGroupKey,
    onSelectGroup,
}) {
    const { groups } = periodData;

    if (!groups.length || groups.every((g) => g.tasks.length === 0)) {
        return (
            <div className="rounded-xl bg-black/25 border border-white/8 px-4 py-8 text-center text-xs text-zinc-400">
                No tasks available to summarize for this period yet.
            </div>
        );
    }

    const activeGroup =
        groups.find((g) => g.key === selectedGroupKey) || groups[0];
    const maxCompletions = Math.max(
        ...groups.map((g) => g.totalCompletions),
        1,
    );

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                {groups.map((group, idx) => {
                    const color = getDimensionColor(group.key, dimension, idx);
                    const isSelected = activeGroup?.key === group.key;
                    const barWidth =
                        group.totalCompletions > 0
                            ? Math.max(
                                  6,
                                  Math.round(
                                      (group.totalCompletions /
                                          maxCompletions) *
                                          100,
                                  ),
                              )
                            : 0;

                    return (
                        <button
                            key={group.key}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectGroup(group.key)}
                            style={{ borderLeftColor: color }}
                            className={`w-full text-left border-l-4 rounded-r-xl px-3.5 py-2.5 transition-colors cursor-pointer border-y border-r ${
                                isSelected
                                    ? "bg-white/8 border-white/20"
                                    : "bg-black/25 border-white/8 hover:bg-white/4"
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-zinc-100 capitalize truncate">
                                    {group.key}
                                </span>
                                <span className="font-mono text-zinc-400 shrink-0 tabular-nums">
                                    {group.totalCompletions} done •{" "}
                                    <strong className="text-zinc-200">
                                        {group.sharePercent}%
                                    </strong>
                                </span>
                            </div>

                            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{
                                        width: `${barWidth}%`,
                                        backgroundColor: color,
                                    }}
                                />
                            </div>
                        </button>
                    );
                })}
            </div>

            {activeGroup && (
                <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2">
                        <span className="text-xs font-semibold text-white capitalize">
                            {activeGroup.key} tasks
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400">
                            {activeGroup.tasks.length}{" "}
                            {activeGroup.tasks.length === 1 ? "task" : "tasks"}
                        </span>
                    </div>

                    {activeGroup.tasks.length === 0 ? (
                        <p className="text-xs text-zinc-500 py-2">
                            No tasks in this group for this period.
                        </p>
                    ) : (
                        <ul className="divide-y divide-white/8">
                            {activeGroup.tasks.map((taskItem) => (
                                <li
                                    key={taskItem.id}
                                    className="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                                >
                                    <div className="min-w-0 flex items-center gap-2">
                                        <span className="font-medium text-zinc-100 truncate">
                                            {taskItem.title}
                                        </span>
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400 shrink-0">
                                            {taskItem.repeat}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] shrink-0">
                                        <span className="text-emerald-400">
                                            ✓ {taskItem.completed} done
                                        </span>
                                        <span className="text-rose-400">
                                            ✕ {taskItem.missed} missed
                                        </span>
                                        <span className="px-2 py-0.5 rounded-md bg-white/6 border border-white/10 text-zinc-100 font-semibold">
                                            {taskItem.successRate}%
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}

export function HistoricalEffectivenessSection({
    tasks = [],
    logs = [],
    timeframe = "week",
    onToggleLogForDate,
    now = new Date(),
}) {
    const [dimension, setDimension] = useState("priority");
    const [selectedDayKey, setSelectedDayKey] = useState(null);
    const [selectedSegmentKey, setSelectedSegmentKey] = useState(null);
    const [selectedGroupKey, setSelectedGroupKey] = useState(null);

    useEffect(() => {
        setSelectedDayKey(null);
        setSelectedSegmentKey(null);
        setSelectedGroupKey(null);
    }, [dimension, timeframe]);

    const todayKey = useMemo(() => getLocalDateKey(now), [now]);

    const weeklyData = useMemo(
        () => buildWeeklyEffectiveness(tasks, logs, dimension, now),
        [tasks, logs, dimension, now],
    );

    const periodData = useMemo(
        () =>
            buildPeriodBreakdownWithTasks(
                tasks,
                logs,
                timeframe,
                dimension,
                now,
            ),
        [tasks, logs, timeframe, dimension, now],
    );

    const isWeekly = timeframe === "week";

    function handleSelectSegment(dayKey, segKey) {
        setSelectedDayKey(dayKey);
        setSelectedSegmentKey(segKey);
    }

    return (
        <section
            aria-label="Historical effectiveness breakdown"
            className="glass-surface rounded-2xl p-4 sm:p-5 border border-white/10 space-y-4"
        >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                        {isWeekly
                            ? "Daily Effectiveness This Week"
                            : "Period Breakdown by Group"}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                        {isWeekly
                            ? "Click or tap a segment in the bar to inspect or edit tasks for that day."
                            : "Select a side-bar group to inspect each task's completions, misses, and success rate."}
                    </p>
                </div>

                <div
                    role="group"
                    aria-label="Group effectiveness by"
                    className="inline-flex items-center self-start sm:self-auto rounded-xl bg-black/35 border border-white/10 p-1"
                >
                    <button
                        type="button"
                        aria-pressed={dimension === "priority"}
                        onClick={() => setDimension("priority")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            dimension === "priority"
                                ? "bg-white text-zinc-950 font-semibold"
                                : "text-zinc-400 hover:text-white"
                        }`}
                    >
                        By Priority
                    </button>
                    <button
                        type="button"
                        aria-pressed={dimension === "category"}
                        onClick={() => setDimension("category")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            dimension === "category"
                                ? "bg-white text-zinc-950 font-semibold"
                                : "text-zinc-400 hover:text-white"
                        }`}
                    >
                        By Category
                    </button>
                </div>
            </div>

            {isWeekly ? (
                <WeeklySegmentChart
                    weeklyData={weeklyData}
                    tasks={tasks}
                    logs={logs}
                    dimension={dimension}
                    keys={weeklyData.keys}
                    selectedDayKey={selectedDayKey}
                    selectedSegmentKey={selectedSegmentKey}
                    onSelectSegment={handleSelectSegment}
                    onToggleLogForDate={onToggleLogForDate}
                    todayKey={todayKey}
                />
            ) : (
                <PeriodSideBarList
                    periodData={periodData}
                    dimension={dimension}
                    selectedGroupKey={selectedGroupKey}
                    onSelectGroup={setSelectedGroupKey}
                />
            )}
        </section>
    );
}
