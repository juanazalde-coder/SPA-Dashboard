import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
    TASK_STATUS,
} from "../constants/taskConstants";

export function calculateTaskStats(tasks = []) {
    const safeTasks = Array.isArray(tasks) ? tasks : [];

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

    const oneTimeCount = total - recurringCount;

    return {
        total,
        completed,
        pending,
        completionRate,
        byCategory,
        byPriority,
        recurring: {
            recurring: recurringCount,
            oneTime: oneTimeCount,
        },
    };
}
