import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
    TASK_STATUS,
} from "../constants/taskConstants";
import { getLocalDateKey } from "./taskHelpers";

function getStartOfCurrentWeek(now = new Date()) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayOffset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - dayOffset);
    start.setHours(0, 0, 0, 0);
    return start;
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

export function calculateTaskStats(
    tasks = [],
    logs = [],
    timeframe = "all",
    now = new Date(),
) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];
    const filteredLogs = filterLogsByTimeframe(logs, timeframe, now);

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
    }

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
            byCategory: historyByCategory,
        },
    };
}
