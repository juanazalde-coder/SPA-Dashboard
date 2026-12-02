// src/components/TaskList.jsx
import { TaskItem } from "./TaskItem";

export function TaskList({ tasks, isLoading, onToggleTask, onRemoveTask }) {
    if (isLoading) {
        return (
            <div className="glass-surface rounded-2xl py-12 text-center">
                <p className="text-sm text-slate-400 animate-pulse">
                    Loading tasks...
                </p>
            </div>
        );
    }

    if (tasks.length === 0) {
        return (
            <div className="glass-surface rounded-2xl py-14 px-6 text-center space-y-2">
                <div className="mx-auto h-10 w-10 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-slate-300 text-sm">
                    ✦
                </div>
                <p className="text-sm font-medium text-slate-200">
                    Nothing to show here
                </p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Switch status filters below or add a new task above to keep
                    your flow moving.
                </p>
            </div>
        );
    }

    return (
        <ul className="space-y-2.5">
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
