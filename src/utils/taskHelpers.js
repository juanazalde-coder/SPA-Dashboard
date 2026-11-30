import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
    TASK_STATUS,
} from "../constants/taskConstants";

// Crear Tareas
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

// Marcar tareas como completadas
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

//Borrar Tareas
export function deleteTask(tasks, taskId) {
    return tasks.filter((task) => task.id !== taskId);
}
