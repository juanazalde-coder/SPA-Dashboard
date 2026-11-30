// src/components/TaskList.jsx
import { TaskItem } from "./TaskItem";

export function TaskList({ tasks, isLoading, onToggleTask, onRemoveTask }) {
    if (isLoading) {
        return <p className="text-sm text-text-muted">Loading tasks...</p>;
    }

    if (tasks.length === 0) {
        return (
            <p className="text-sm text-text-muted border border-dashed border-border rounded-lg p-6 text-center">
                No tasks yet. Create one above to test persistence.
            </p>
        );
    }

    return (
        <ul className="space-y-2">
            {tasks.map((task) => (
                <TaskItem
                    key={task.id}
                    task={task}
                    onToggleTask={onToggleTask}
                    onRemoveTask={onRemoveTask}
                />
            ))}
        </ul>
    );
}
