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

function diffDaysInclusive(startKey, endKey) {
    if (!startKey || !endKey || startKey > endKey) return 0;
    const start = parseDateKeyToLocalDate(startKey);
    const end = parseDateKeyToLocalDate(endKey);
    const msPerDay = 1000 * 60 * 60 * 24;
    return Math.round((end - start) / msPerDay) + 1;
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

// Convierte una fecha ("YYYY-MM-DD") en la clave de su período según frecuencia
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

    if (frequency === REPEAT_FREQUENCY.YEARLY) {
        return String(dateKey).slice(0, 4); // "YYYY"
    }

    return null;
}

// Avanza una clave de período en 1 unidad hacia adelante
function stepPeriodKeyForward(periodKey, frequency) {
    if (frequency === REPEAT_FREQUENCY.DAILY) {
        return addDaysToDateKey(periodKey, 1);
    }

    if (frequency === REPEAT_FREQUENCY.WEEKLY) {
        return addDaysToDateKey(periodKey, 7);
    }

    if (frequency === REPEAT_FREQUENCY.MONTHLY) {
        const [year, month] = String(periodKey).split("-").map(Number);
        const nextDate = new Date(year, month || 1, 1); // mes siguiente (0-indexed ya suma 1)
        return `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
    }

    return null;
}

// Genera todas las claves de período en [startPeriodKey, endPeriodKey]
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

function getFrequencyUnitLabel(frequency) {
    if (frequency === REPEAT_FREQUENCY.WEEKLY) return "w";
    if (frequency === REPEAT_FREQUENCY.MONTHLY) return "m";
    return "d";
}

export function filterLogsByTimeframe(
    logs = [],
    timeframe = "all",
    now = new Date(),
) {
    const safeLogs = Array.isArray(logs) ? logs : [];
    const todayKey = getLocalDateKey(now);

    if (timeframe === "today") {
        return safeLogs.filter((log) => log.dateKey === todayKey);
    }

    if (timeframe === "week") {
        const weekStartKey = getLocalDateKey(getStartOfCurrentWeek(now));
        return safeLogs.filter(
            (log) => log.dateKey >= weekStartKey && log.dateKey <= todayKey,
        );
    }

    if (timeframe === "month") {
        const currentMonthPrefix = todayKey.slice(0, 7);
        return safeLogs.filter((log) =>
            String(log.dateKey || "").startsWith(currentMonthPrefix),
        );
    }

    return safeLogs;
}

export function calculateStreaks(logs = [], now = new Date()) {
    const safeLogs = Array.isArray(logs) ? logs : [];
    const uniqueDays = Array.from(
        new Set(safeLogs.map((log) => log?.dateKey).filter(Boolean)),
    ).sort();

    if (uniqueDays.length === 0) {
        return { currentStreak: 0, bestStreak: 0 };
    }

    let bestStreak = 1;
    let runningStreak = 1;

    for (let i = 1; i < uniqueDays.length; i += 1) {
        const expectedNext = addDaysToDateKey(uniqueDays[i - 1], 1);
        if (uniqueDays[i] === expectedNext) {
            runningStreak += 1;
            if (runningStreak > bestStreak) {
                bestStreak = runningStreak;
            }
        } else {
            runningStreak = 1;
        }
    }

    const todayKey = getLocalDateKey(now);
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const lastActiveDay = uniqueDays[uniqueDays.length - 1];

    let currentStreak = 0;
    if (lastActiveDay === todayKey || lastActiveDay === yesterdayKey) {
        currentStreak = 1;
        for (let i = uniqueDays.length - 1; i > 0; i -= 1) {
            const expectedPrev = addDaysToDateKey(uniqueDays[i], -1);
            if (uniqueDays[i - 1] === expectedPrev) {
                currentStreak += 1;
            } else {
                break;
            }
        }
    }

    return { currentStreak, bestStreak };
}

// Consistencia generalizada para daily, weekly y monthly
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
                unitLabel: getFrequencyUnitLabel(frequency),
                completedPeriods,
                missedPeriods,
                eligiblePeriods,
                completionRate,
                // Alias retrocompatible por si algo ya leía completedDays / missedDays / eligibleDays
                completedDays: completedPeriods,
                missedDays: missedPeriods,
                eligibleDays: eligiblePeriods,
            };
        })
        .sort((a, b) => a.completionRate - b.completionRate);
}

// Registro de tareas anuales cumplidas (ordenado por fecha de completado más reciente)
export function getYearlyCompletionLog(tasks = [], logs = []) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const safeLogs = Array.isArray(logs) ? logs : [];
    const taskMap = new Map(safeTasks.map((task) => [task.id, task]));

    return safeLogs
        .filter((log) => {
            const linkedTask = taskMap.get(log.taskId);
            const repeatType = log.repeat || linkedTask?.repeat;
            return repeatType === REPEAT_FREQUENCY.YEARLY;
        })
        .map((log) => ({
            id: log.id,
            taskId: log.taskId,
            title:
                log.taskTitle ||
                taskMap.get(log.taskId)?.title ||
                "Yearly task",
            category: log.category || DEFAULT_CATEGORIES[0],
            priority: log.priority || TASK_PRIORITY.MEDIUM,
            year: log.dateKey ? String(log.dateKey).slice(0, 4) : "—",
            dateKey: log.dateKey || "—",
            completedAt: log.completedAt,
            isDeleted: !taskMap.has(log.taskId),
        }))
        .sort((a, b) =>
            String(b.completedAt || "").localeCompare(
                String(a.completedAt || ""),
            ),
        );
}

export function calculateArchivedHistory(tasks = [], logs = []) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const safeLogs = Array.isArray(logs) ? logs : [];
    const activeTaskIds = new Set(safeTasks.map((task) => task.id));

    const archivedMap = new Map();

    for (const log of safeLogs) {
        if (!log?.taskId || activeTaskIds.has(log.taskId)) continue;

        if (!archivedMap.has(log.taskId)) {
            archivedMap.set(log.taskId, {
                taskId: log.taskId,
                title: log.taskTitle || "Deleted task",
                category: log.category || DEFAULT_CATEGORIES[0],
                priority: log.priority || TASK_PRIORITY.MEDIUM,
                totalCompletions: 0,
                lastCompletedDate: log.dateKey || null,
            });
        }

        const entry = archivedMap.get(log.taskId);
        entry.totalCompletions += 1;
        if (
            log.dateKey &&
            (!entry.lastCompletedDate || log.dateKey > entry.lastCompletedDate)
        ) {
            entry.lastCompletedDate = log.dateKey;
        }
    }

    return Array.from(archivedMap.values()).sort(
        (a, b) => b.totalCompletions - a.totalCompletions,
    );
}

export function calculateTaskStats(
    tasks = [],
    logs = [],
    timeframe = "all",
    now = new Date(),
) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const safeLogs = Array.isArray(logs) ? logs : [];
    const filteredLogs = filterLogsByTimeframe(safeLogs, timeframe, now);
    const todayKey = getLocalDateKey(now);

    const total = safeTasks.length;
    const completed = safeTasks.filter(
        (task) => task.status === TASK_STATUS.COMPLETED,
    ).length;
    const pending = total - completed;
    const completionRate =
        total > 0 ? Math.round((completed / total) * 100) : 0;

    const byCategory = DEFAULT_CATEGORIES.reduce((acc, category) => {
        acc[category] = 0;
        return acc;
    }, {});

    const historyByCategory = DEFAULT_CATEGORIES.reduce((acc, category) => {
        acc[category] = 0;
        return acc;
    }, {});

    const byPriority = Object.values(TASK_PRIORITY).reduce((acc, priority) => {
        acc[priority] = 0;
        return acc;
    }, {});

    const historyByPriority = Object.values(TASK_PRIORITY).reduce(
        (acc, priority) => {
            acc[priority] = 0;
            return acc;
        },
        {},
    );

    let recurringCount = 0;

    for (const task of safeTasks) {
        if (Object.prototype.hasOwnProperty.call(byCategory, task.category)) {
            byCategory[task.category] += 1;
        } else {
            byCategory[task.category] = (byCategory[task.category] || 0) + 1;
        }

        if (Object.prototype.hasOwnProperty.call(byPriority, task.priority)) {
            byPriority[task.priority] += 1;
        }

        if (task.repeat && task.repeat !== REPEAT_FREQUENCY.NONE) {
            recurringCount += 1;
        }
    }

    const completionsByDay = new Map();

    for (const log of filteredLogs) {
        if (
            Object.prototype.hasOwnProperty.call(
                historyByCategory,
                log.category,
            )
        ) {
            historyByCategory[log.category] += 1;
        } else if (log.category) {
            historyByCategory[log.category] =
                (historyByCategory[log.category] || 0) + 1;
        }

        if (
            Object.prototype.hasOwnProperty.call(
                historyByPriority,
                log.priority,
            )
        ) {
            historyByPriority[log.priority] += 1;
        }

        if (log.dateKey) {
            completionsByDay.set(
                log.dateKey,
                (completionsByDay.get(log.dateKey) || 0) + 1,
            );
        }
    }

    let bestDay = null;
    for (const [dateKey, count] of completionsByDay.entries()) {
        if (!bestDay || count > bestDay.count) {
            bestDay = { dateKey, count };
        }
    }

    const explicitStartKey = getTimeframeStartKey(timeframe, now);
    const earliestLogKey =
        filteredLogs.length > 0
            ? filteredLogs.reduce(
                  (min, log) =>
                      log.dateKey && log.dateKey < min ? log.dateKey : min,
                  todayKey,
              )
            : todayKey;

    const effectivePeriodStart = explicitStartKey || earliestLogKey;
    const elapsedDays = Math.max(
        1,
        diffDaysInclusive(effectivePeriodStart, todayKey),
    );
    const dailyAverage =
        filteredLogs.length > 0
            ? Number((filteredLogs.length / elapsedDays).toFixed(1))
            : 0;

    return {
        total,
        completed,
        pending,
        completionRate,
        byCategory,
        byPriority,
        recurring: {
            recurring: recurringCount,
            oneTime: total - recurringCount,
        },
        history: {
            timeframe,
            completedCount: filteredLogs.length,
            dailyAverage,
            bestDay,
            byCategory: historyByCategory,
            byPriority: historyByPriority,
            streaks: calculateStreaks(safeLogs, now),
        },
        habitConsistency: calculateHabitConsistency(
            safeTasks,
            safeLogs,
            timeframe,
            now,
        ),
        yearlyCompletions: getYearlyCompletionLog(safeTasks, safeLogs),
        archivedHistory: calculateArchivedHistory(safeTasks, safeLogs),
    };
}
