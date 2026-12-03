import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
    TASK_STATUS,
} from "../constants/taskConstants";

export function createTask({
    title,
    category = DEFAULT_CATEGORIES[0],
    priority = TASK_PRIORITY.MEDIUM,
    repeat = REPEAT_FREQUENCY.NONE,
    scheduledTime = null,
}) {
    const cleanTitle = typeof title === "string" ? title.trim() : "";

    if (!cleanTitle) {
        throw new Error("Task title is required.");
    }

    return {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        category,
        priority,
        repeat,
        scheduledTime,
        status: TASK_STATUS.PENDING,
        createdAt: new Date().toISOString(),
        completedAt: null,
    };
}

export function editTask(tasks, taskId, updatedFields) {
    const cleanTitle =
        typeof updatedFields.title === "string"
            ? updatedFields.title.trim()
            : undefined;

    if (cleanTitle !== undefined && !cleanTitle) {
        throw new Error("Task title cannot be empty.");
    }

    return tasks.map((task) => {
        if (task.id !== taskId) {
            return task;
        }

        return {
            ...task,
            ...updatedFields,
            ...(cleanTitle !== undefined ? { title: cleanTitle } : {}),
            updatedAt: new Date().toISOString(),
        };
    });
}

export function toggleTaskStatus(tasks, taskId) {
    return tasks.map((task) => {
        if (task.id !== taskId) {
            return task;
        }

        const isCompleting = task.status !== TASK_STATUS.COMPLETED;

        return {
            ...task,
            status: isCompleting ? TASK_STATUS.COMPLETED : TASK_STATUS.PENDING,
            completedAt: isCompleting ? new Date().toISOString() : null,
        };
    });
}

export function deleteTask(tasks, taskId) {
    return tasks.filter((task) => task.id !== taskId);
}

export function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function createCompletionLog(task, date = new Date()) {
    const randomSuffix = Math.random().toString(36).slice(2, 6);
    return {
        id: `log-${Date.now()}-${randomSuffix}`,
        taskId: task.id,
        taskTitle: task.title,
        category: task.category,
        priority: task.priority,
        repeat: task.repeat || REPEAT_FREQUENCY.NONE,
        completedAt: date.toISOString(),
        dateKey: getLocalDateKey(date),
    };
}

function getPeriodKeyForRepeat(dateKey, repeat) {
    if (!dateKey) return null;

    if (repeat === REPEAT_FREQUENCY.DAILY) {
        return dateKey;
    }

    if (repeat === REPEAT_FREQUENCY.WEEKLY) {
        const [year, month, day] = String(dateKey).split("-").map(Number);
        const date = new Date(year, (month || 1) - 1, day || 1);
        const dayOffset = (date.getDay() + 6) % 7;
        date.setDate(date.getDate() - dayOffset);
        return getLocalDateKey(date);
    }

    if (repeat === REPEAT_FREQUENCY.MONTHLY) {
        return String(dateKey).slice(0, 7);
    }

    if (repeat === REPEAT_FREQUENCY.YEARLY) {
        return String(dateKey).slice(0, 4);
    }

    return null;
}

export function resetExpiredRecurringTasks(tasks = [], now = new Date()) {
    const todayKey = getLocalDateKey(now);
    let changed = false;

    const nextTasks = tasks.map((task) => {
        if (
            task.status !== TASK_STATUS.COMPLETED ||
            !task.repeat ||
            task.repeat === REPEAT_FREQUENCY.NONE
        ) {
            return task;
        }

        const completedKey = task.completedAt
            ? getLocalDateKey(new Date(task.completedAt))
            : null;

        if (!completedKey) {
            changed = true;
            return {
                ...task,
                status: TASK_STATUS.PENDING,
                completedAt: null,
            };
        }

        const currentPeriod = getPeriodKeyForRepeat(todayKey, task.repeat);
        const completedPeriod = getPeriodKeyForRepeat(
            completedKey,
            task.repeat,
        );

        if (
            currentPeriod &&
            completedPeriod &&
            currentPeriod !== completedPeriod
        ) {
            changed = true;
            return {
                ...task,
                status: TASK_STATUS.PENDING,
                completedAt: null,
            };
        }

        return task;
    });

    return { tasks: nextTasks, changed };
}
