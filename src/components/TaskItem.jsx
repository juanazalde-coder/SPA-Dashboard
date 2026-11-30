// src/components/TaskItem.jsx
import { REPEAT_FREQUENCY, TASK_STATUS } from "../constants/taskConstants";

export function TaskItem({ task, onToggleTask, onRemoveTask }) {
    const isDone = task.status === TASK_STATUS.COMPLETED;

    return (
        <li className="flex items-center justify-between gap-4 bg-surface border border-border rounded-lg px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
                <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => onToggleTask(task.id)}
                    aria-label={`Mark "${task.title}" as ${isDone ? "pending" : "completed"}`}
                    className="h-4 w-4 accent-success cursor-pointer"
                />

                <div className="min-w-0">
                    <p
                        className={`text-sm font-medium truncate ${
                            isDone
                                ? "line-through text-text-muted"
                                : "text-text-primary"
                        }`}
                    >
                        {task.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary mt-0.5">
                        <span>{task.category}</span>
                        <span>•</span>
                        <span>{task.priority}</span>
                        {task.repeat !== REPEAT_FREQUENCY.NONE && (
                            <>
                                <span>•</span>
                                <span>{task.repeat}</span>
                            </>
                        )}
                        {task.scheduledTime && (
                            <>
                                <span>•</span>
                                <span>{task.scheduledTime}</span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={() => onRemoveTask(task.id)}
                className="text-xs text-text-muted hover:text-danger transition-colors cursor-pointer"
            >
                Delete
            </button>
        </li>
    );
}
