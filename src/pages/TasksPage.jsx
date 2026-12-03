// src/pages/TasksPage.jsx
import { useState } from "react";
import { StatsOverview } from "../components/StatsOverview";
import { TaskForm } from "../components/TaskForm";
import { TaskList } from "../components/TaskList";
import { TASK_STATUS } from "../constants/taskConstants";
import { calculateTaskStats } from "../utils/taskStats";

export function TasksPage({
    tasks,
    logs,
    isLoading,
    error,
    addTask,
    toggleTask,
    updateTask,
    removeTask,
}) {
    const [showCompleted, setShowCompleted] = useState(false);
    const stats = calculateTaskStats(tasks, logs, "all");

    const todayLabel = new Date().toLocaleDateString(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
    });

    const pendingTasks = tasks.filter(
        (task) => task.status !== TASK_STATUS.COMPLETED,
    );
    const completedTasks = tasks.filter(
        (task) => task.status === TASK_STATUS.COMPLETED,
    );

    const visibleTasks = showCompleted ? completedTasks : pendingTasks;

    return (
        <div className="space-y-6">
            {error && (
                <div
                    role="alert"
                    className="bg-rose-500/10 border border-rose-400/30 text-rose-300 text-sm px-4 py-3 rounded-xl"
                >
                    {error}
                </div>
            )}

            {/* Encabezado limpio + Stats */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/8">
                <div>
                    <h2
                        id="tasks-heading"
                        className="text-2xl font-semibold tracking-tight text-white"
                    >
                        {showCompleted ? "Completed Tasks" : "Today's Flow"}
                    </h2>
                    <p className="text-xs text-zinc-400 capitalize mt-1">
                        {todayLabel} • {stats.pending} remaining
                    </p>
                </div>

                <StatsOverview
                    total={stats.total}
                    completed={stats.completed}
                    completionRate={stats.completionRate}
                />
            </div>

            {/* Disparador y formulario de creación arriba de la lista */}
            {!showCompleted && <TaskForm onAddTask={addTask} />}

            {/* Lista principal */}
            <section aria-labelledby="tasks-heading" className="space-y-3">
                <TaskList
                    tasks={visibleTasks}
                    isLoading={isLoading}
                    onToggleTask={toggleTask}
                    onUpdateTask={updateTask}
                    onRemoveTask={removeTask}
                />
            </section>

            {/* Botón uniforme debajo de la lista para alternar completadas / pendientes */}
            <button
                type="button"
                aria-pressed={showCompleted}
                onClick={() => setShowCompleted((prev) => !prev)}
                className="w-full glass-surface rounded-2xl px-4 py-3.5 flex items-center justify-center gap-2.5 text-sm font-medium text-zinc-200 hover:text-white cursor-pointer group"
            >
                <span
                    aria-hidden="true"
                    className={`h-6 w-6 rounded-lg border flex items-center justify-center text-xs font-semibold group-hover:scale-105 transition-transform ${
                        showCompleted
                            ? "bg-indigo-500/20 border-indigo-400/30 text-indigo-300"
                            : "bg-emerald-500/20 border-emerald-400/30 text-emerald-300"
                    }`}
                >
                    {showCompleted ? "←" : "✓"}
                </span>
                <span>
                    {showCompleted
                        ? `Back to Pending (${pendingTasks.length})`
                        : `Show Completed (${completedTasks.length})`}
                </span>
            </button>
        </div>
    );
}
