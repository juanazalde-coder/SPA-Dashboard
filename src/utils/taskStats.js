// src/utils/taskStats.js
import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
    TASK_STATUS,
} from "../constants/taskConstants";
import { getLocalDateKey } from "./taskHelpers";

function parseDateKeyToLocalDate(dateKey) {
    const [year, month, day] = String(dateKey).split("-").map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
}

function addDaysToDateKey(dateKey, daysToAdd) {
    const date = parseDateKeyToLocalDate(dateKey);
    date.setDate(date.getDate() + daysToAdd);
    return getLocalDateKey(date);
}

function getStartOfCurrentWeek(now = new Date()) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayOffset = (start.getDay() + 6) % 7; // lunes = 0
    start.setDate(start.getDate() - dayOffset);
    start.setHours(0, 0, 0, 0);
    return start;
}

function getTimeframeStartKey(timeframe, now = new Date()) {
    const todayKey = getLocalDateKey(now);

    if (timeframe === "today") return todayKey;
    if (timeframe === "week")
        return getLocalDateKey(getStartOfCurrentWeek(now));
    if (timeframe === "month") return `${todayKey.slice(0, 7)}-01`;

    return null;
}

function getPeriodKeyForDateKey(dateKey, frequency) {
    if (!dateKey) return null;

    if (frequency === REPEAT_FREQUENCY.DAILY) {
        return dateKey; // "YYYY-MM-DD"
    }

    if (frequency === REPEAT_FREQUENCY.WEEKLY) {
        const date = parseDateKeyToLocalDate(dateKey);
        const dayOffset = (date.getDay() + 6) % 7;
        date.setDate(date.getDate() - dayOffset);
        return getLocalDateKey(date); // Lunes de esa semana: "YYYY-MM-DD"
    }

    if (frequency === REPEAT_FREQUENCY.MONTHLY) {
        return String(dateKey).slice(0, 7); // "YYYY-MM"
    }

    return null;
}

function stepPeriodKeyForward(periodKey, frequency) {
    if (frequency === REPEAT_FREQUENCY.DAILY) {
        return addDaysToDateKey(periodKey, 1);
    }

    if (frequency === REPEAT_FREQUENCY.WEEKLY) {
        return addDaysToDateKey(periodKey, 7);
    }

    if (frequency === REPEAT_FREQUENCY.MONTHLY) {
        const [year, month] = String(periodKey).split("-").map(Number);
        const nextDate = new Date(year, month || 1, 1);
        return `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
    }

    return null;
}

function buildPeriodKeysRange(startKey, endKey, frequency) {
    const startPeriod = getPeriodKeyForDateKey(startKey, frequency);
    const endPeriod = getPeriodKeyForDateKey(endKey, frequency);

    if (!startPeriod || !endPeriod || startPeriod > endPeriod) {
        return [];
    }

    const keys = [];
    let cursor = startPeriod;
    let guard = 0;

    while (cursor <= endPeriod && guard < 1200) {
        keys.push(cursor);
        const next = stepPeriodKeyForward(cursor, frequency);
        if (!next || next <= cursor) break;
        cursor = next;
        guard += 1;
    }

    return keys;
}

export function filterLogsByTimeframe(
    logs = [],
    timeframe = "all",
    now = new Date(),
) {
    const safeLogs = Array.isArray(logs) ? logs : [];
    const todayKey = getLocalDateKey(now);
    const startKey = getTimeframeStartKey(timeframe, now);

    return safeLogs.filter((log) => {
        if (!log?.dateKey || log.dateKey > todayKey) return false;
        if (timeframe === "today") return log.dateKey === todayKey;
        if (startKey) return log.dateKey >= startKey;
        return true;
    });
}

function resolveDimensionKey(log, taskById, dimension) {
    const task = log.taskId ? taskById.get(log.taskId) : null;
    if (dimension === "category") {
        return task?.category || log.category || DEFAULT_CATEGORIES[0];
    }
    return task?.priority || log.priority || TASK_PRIORITY.MEDIUM;
}

function resolveTaskTitle(log, taskById) {
    const task = log.taskId ? taskById.get(log.taskId) : null;
    return task?.title || log.taskTitle || log.title || "Untitled task";
}

function getTaskDimensionKey(task, dimension) {
    if (dimension === "category") {
        return task?.category || DEFAULT_CATEGORIES[0];
    }
    return task?.priority || TASK_PRIORITY.MEDIUM;
}

export function buildWeeklyEffectiveness(
    tasks = [],
    logs = [],
    dimension = "priority",
    now = new Date(),
) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const taskById = new Map(safeTasks.map((t) => [t.id, t]));
    const weekLogs = filterLogsByTimeframe(logs, "week", now);
    const mondayKey = getLocalDateKey(getStartOfCurrentWeek(now));
    const todayKey = getLocalDateKey(now);

    const baseKeys =
        dimension === "category"
            ? DEFAULT_CATEGORIES
            : Object.values(TASK_PRIORITY);

    const keysSet = new Set([
        ...baseKeys,
        ...safeTasks.map((t) => t?.[dimension]).filter(Boolean),
    ]);

    const days = Array.from({ length: 7 }, (_, idx) => {
        const dateKey = addDaysToDateKey(mondayKey, idx);
        const dateObj = parseDateKeyToLocalDate(dateKey);
        const label = dateObj.toLocaleDateString(undefined, {
            weekday: "short",
        });

        return {
            dateKey,
            label,
            total: 0,
            byKey: {},
            entriesByKey: {},
            missedByKey: {},
        };
    });

    const dayMap = new Map(days.map((d) => [d.dateKey, d]));
    const completedTaskIdsByDay = new Map(
        days.map((d) => [d.dateKey, new Set()]),
    );

    for (let i = 0; i < weekLogs.length; i += 1) {
        const log = weekLogs[i];
        const day = dayMap.get(log.dateKey);
        if (!day) continue;

        const dimKey = resolveDimensionKey(log, taskById, dimension);
        const linkedTask = log.taskId ? taskById.get(log.taskId) : null;
        const title = resolveTaskTitle(log, taskById);

        keysSet.add(dimKey);
        day.total += 1;
        day.byKey[dimKey] = (day.byKey[dimKey] || 0) + 1;

        if (log.taskId) {
            completedTaskIdsByDay.get(log.dateKey)?.add(log.taskId);
        }

        if (!day.entriesByKey[dimKey]) {
            day.entriesByKey[dimKey] = [];
        }
        day.entriesByKey[dimKey].push({
            id:
                log.id ??
                `${log.taskId || title}-${log.dateKey}-${dimKey}-${i}`,
            taskId: log.taskId ?? null,
            title,
            repeat: linkedTask?.repeat || null,
            dateKey: log.dateKey,
        });
    }

    const keys = Array.from(keysSet);
    const avgPerDay =
        days.length > 0
            ? Number((weekLogs.length / days.length).toFixed(1))
            : 0;

    for (const day of days) {
        const normalizedCounts = {};
        const normalizedEntries = {};
        const normalizedMissed = {};
        const doneIdsOnDay =
            completedTaskIdsByDay.get(day.dateKey) || new Set();

        for (const k of keys) {
            normalizedCounts[k] = day.byKey[k] || 0;
            normalizedEntries[k] = day.entriesByKey[k] || [];
            normalizedMissed[k] = [];
        }

        if (day.dateKey <= todayKey) {
            for (const task of safeTasks) {
                const createdKey = task.createdAt
                    ? getLocalDateKey(new Date(task.createdAt))
                    : todayKey;

                if (createdKey > day.dateKey) continue;
                if (task.id && doneIdsOnDay.has(task.id)) continue;

                const isCompletedOneOff =
                    !task.repeat && task.status === TASK_STATUS.COMPLETED;
                if (isCompletedOneOff) continue;

                const dimKey = getTaskDimensionKey(task, dimension);
                if (!normalizedMissed[dimKey]) {
                    normalizedMissed[dimKey] = [];
                }
                normalizedMissed[dimKey].push({
                    id: `missed-${task.id ?? task.title}-${day.dateKey}`,
                    taskId: task.id ?? null,
                    title: task.title || "Untitled task",
                    repeat: task.repeat || null,
                    dateKey: day.dateKey,
                });
            }
        }

        day.byKey = normalizedCounts;
        day.entriesByKey = normalizedEntries;
        day.missedByKey = normalizedMissed;
        day.vsAverage = Number((day.total - avgPerDay).toFixed(1));
    }

    const maxDayTotal = days.reduce((acc, d) => Math.max(acc, d.total), 0);

    return {
        keys,
        days,
        maxDayTotal,
        avgPerDay,
        totalCompletions: weekLogs.length,
    };
}

export function buildPeriodBreakdownWithTasks(
    tasks = [],
    logs = [],
    timeframe = "month",
    dimension = "priority",
    now = new Date(),
) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const safeLogs = Array.isArray(logs) ? logs : [];
    const taskById = new Map(safeTasks.map((t) => [t.id, t]));
    const periodLogs = filterLogsByTimeframe(logs, timeframe, now);
    const todayKey = getLocalDateKey(now);
    const timeframeStartKey = getTimeframeStartKey(timeframe, now);

    const trackedFrequencies = new Set([
        REPEAT_FREQUENCY.DAILY,
        REPEAT_FREQUENCY.WEEKLY,
        REPEAT_FREQUENCY.MONTHLY,
    ]);

    const baseKeys =
        dimension === "category"
            ? DEFAULT_CATEGORIES
            : Object.values(TASK_PRIORITY);

    const allKeys = Array.from(
        new Set([
            ...baseKeys,
            ...safeTasks.map((t) => t?.[dimension]).filter(Boolean),
            ...periodLogs.map((l) =>
                resolveDimensionKey(l, taskById, dimension),
            ),
        ]),
    );

    const groupsMap = new Map(
        allKeys.map((key) => [
            key,
            {
                key,
                totalCompletions: 0,
                taskMap: new Map(),
            },
        ]),
    );

    // Registrar tareas conocidas y calcular completadas / falladas / % éxito en el período
    for (const task of safeTasks) {
        const dimKey = getTaskDimensionKey(task, dimension);
        const group = groupsMap.get(dimKey);
        if (!group) continue;

        const taskKey = String(task.id ?? task.title);
        const createdKey = task.createdAt
            ? getLocalDateKey(new Date(task.createdAt))
            : todayKey;

        const effectiveStartKey = timeframeStartKey
            ? timeframeStartKey > createdKey
                ? timeframeStartKey
                : createdKey
            : createdKey;

        const taskLogsInRange = periodLogs.filter(
            (log) =>
                (task.id && log.taskId === task.id) ||
                (!task.id && resolveTaskTitle(log, taskById) === task.title),
        );

        let completed = 0;
        let missed = 0;
        let successRate = 0;

        if (trackedFrequencies.has(task.repeat)) {
            const eligiblePeriodsList = buildPeriodKeysRange(
                effectiveStartKey,
                todayKey,
                task.repeat,
            );
            const eligibleSet = new Set(eligiblePeriodsList);
            const completedPeriodsSet = new Set();

            for (const log of taskLogsInRange) {
                if (log.dateKey < effectiveStartKey || log.dateKey > todayKey)
                    continue;
                const periodKey = getPeriodKeyForDateKey(
                    log.dateKey,
                    task.repeat,
                );
                if (periodKey && eligibleSet.has(periodKey)) {
                    completedPeriodsSet.add(periodKey);
                }
            }

            completed = completedPeriodsSet.size;
            missed = Math.max(0, eligiblePeriodsList.length - completed);
            successRate =
                eligiblePeriodsList.length > 0
                    ? Math.round((completed / eligiblePeriodsList.length) * 100)
                    : 0;
        } else {
            const doneCount = taskLogsInRange.length;
            const isAlreadyCompletedOverall =
                task.status === TASK_STATUS.COMPLETED;

            if (doneCount > 0) {
                completed = doneCount;
                missed = 0;
                successRate = 100;
            } else if (createdKey <= todayKey && !isAlreadyCompletedOverall) {
                completed = 0;
                missed = 1;
                successRate = 0;
            } else {
                completed = isAlreadyCompletedOverall ? 1 : 0;
                missed = 0;
                successRate = isAlreadyCompletedOverall ? 100 : 0;
            }
        }

        group.taskMap.set(taskKey, {
            id: task.id ?? taskKey,
            title: task.title || "Untitled task",
            repeat: task.repeat || "one-off",
            completed,
            missed,
            successRate,
        });
    }

    // Sumar completions del período por grupo y contemplar logs huérfanos
    for (const log of periodLogs) {
        const dimKey = resolveDimensionKey(log, taskById, dimension);
        const group = groupsMap.get(dimKey);
        if (!group) continue;

        group.totalCompletions += 1;

        const linkedTask = log.taskId ? taskById.get(log.taskId) : null;
        if (!linkedTask) {
            const title = resolveTaskTitle(log, taskById);
            const taskKey = String(log.taskId ?? title);
            if (!group.taskMap.has(taskKey)) {
                group.taskMap.set(taskKey, {
                    id: taskKey,
                    title,
                    repeat: log.repeat || "one-off",
                    completed: 1,
                    missed: 0,
                    successRate: 100,
                });
            }
        }
    }

    const totalAll = Array.from(groupsMap.values()).reduce(
        (acc, g) => acc + g.totalCompletions,
        0,
    );

    const groups = Array.from(groupsMap.values())
        .map((group) => {
            const tasksList = Array.from(group.taskMap.values()).sort(
                (a, b) =>
                    b.successRate - a.successRate ||
                    b.completed - a.completed ||
                    a.title.localeCompare(b.title),
            );

            return {
                key: group.key,
                totalCompletions: group.totalCompletions,
                sharePercent:
                    totalAll > 0
                        ? Math.round((group.totalCompletions / totalAll) * 100)
                        : 0,
                tasks: tasksList,
            };
        })
        .sort((a, b) => b.totalCompletions - a.totalCompletions);

    return {
        totalCompletions: totalAll,
        groups,
    };
}

export function calculateHabitConsistency(
    tasks = [],
    logs = [],
    timeframe = "all",
    now = new Date(),
) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const safeLogs = Array.isArray(logs) ? logs : [];
    const todayKey = getLocalDateKey(now);
    const timeframeStartKey = getTimeframeStartKey(timeframe, now);

    const trackedFrequencies = new Set([
        REPEAT_FREQUENCY.DAILY,
        REPEAT_FREQUENCY.WEEKLY,
        REPEAT_FREQUENCY.MONTHLY,
    ]);

    const logsByTask = new Map();
    for (const log of safeLogs) {
        if (!log?.taskId || !log?.dateKey) continue;
        if (!logsByTask.has(log.taskId)) {
            logsByTask.set(log.taskId, []);
        }
        logsByTask.get(log.taskId).push(log);
    }

    return safeTasks
        .filter((task) => trackedFrequencies.has(task.repeat))
        .map((task) => {
            const frequency = task.repeat;
            const createdKey = task.createdAt
                ? getLocalDateKey(new Date(task.createdAt))
                : todayKey;

            const effectiveStartKey = timeframeStartKey
                ? timeframeStartKey > createdKey
                    ? timeframeStartKey
                    : createdKey
                : createdKey;

            const eligiblePeriodsList = buildPeriodKeysRange(
                effectiveStartKey,
                todayKey,
                frequency,
            );
            const eligibleSet = new Set(eligiblePeriodsList);
            const eligiblePeriods = eligiblePeriodsList.length;

            const completedPeriodsSet = new Set();
            const taskLogs = logsByTask.get(task.id) || [];

            for (const log of taskLogs) {
                if (log.dateKey < effectiveStartKey || log.dateKey > todayKey)
                    continue;
                const periodKey = getPeriodKeyForDateKey(
                    log.dateKey,
                    frequency,
                );
                if (periodKey && eligibleSet.has(periodKey)) {
                    completedPeriodsSet.add(periodKey);
                }
            }

            const completedPeriods = completedPeriodsSet.size;
            const missedPeriods = Math.max(
                0,
                eligiblePeriods - completedPeriods,
            );
            const completionRate =
                eligiblePeriods > 0
                    ? Math.round((completedPeriods / eligiblePeriods) * 100)
                    : 0;

            return {
                taskId: task.id,
                title: task.title,
                category: task.category,
                priority: task.priority,
                repeat: frequency,
                completedPeriods,
                missedPeriods,
                eligiblePeriods,
                completionRate,
            };
        })
        .sort((a, b) => a.completionRate - b.completionRate);
}

function buildGroupBreakdown(tasks, keys, field) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const totalAll = safeTasks.length;

    const baseKeys = Array.from(
        new Set([...keys, ...safeTasks.map((t) => t?.[field]).filter(Boolean)]),
    );

    return baseKeys.map((key) => {
        const matching = safeTasks.filter((t) => t?.[field] === key);
        const total = matching.length;
        const completed = matching.filter(
            (t) => t.status === TASK_STATUS.COMPLETED,
        ).length;
        const pending = total - completed;
        const completionRate =
            total > 0 ? Math.round((completed / total) * 100) : 0;
        const sharePercent =
            totalAll > 0 ? Math.round((total / totalAll) * 100) : 0;

        return {
            key,
            total,
            completed,
            pending,
            completionRate,
            sharePercent,
        };
    });
}

export function calculateTaskStats(
    tasks = [],
    logs = [],
    timeframe = "all",
    now = new Date(),
) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const safeLogs = Array.isArray(logs) ? logs : [];

    const total = safeTasks.length;
    const completed = safeTasks.filter(
        (task) => task.status === TASK_STATUS.COMPLETED,
    ).length;
    const pending = total - completed;
    const completionRate =
        total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
        total,
        completed,
        pending,
        completionRate,
        habitConsistency: calculateHabitConsistency(
            safeTasks,
            safeLogs,
            timeframe,
            now,
        ),
        priorityBreakdown: buildGroupBreakdown(
            safeTasks,
            Object.values(TASK_PRIORITY),
            "priority",
        ),
        categoryBreakdown: buildGroupBreakdown(
            safeTasks,
            DEFAULT_CATEGORIES,
            "category",
        ),
    };
}
