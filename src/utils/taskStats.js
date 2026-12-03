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
