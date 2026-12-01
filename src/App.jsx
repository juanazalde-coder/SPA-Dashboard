// src/App.jsx
import { AnalyticsSection } from "./components/AnalyticsSection";
import { StatsOverview } from "./components/StatsOverview";
import { TaskForm } from "./components/TaskForm";
import { TaskList } from "./components/TaskList";
import { useTasks } from "./hooks/useTasks";
import { calculateTaskStats } from "./utils/taskStats";

export default function App() {
    const { tasks, logs, isLoading, error, addTask, toggleTask, removeTask } =
        useTasks();

    const stats = calculateTaskStats(tasks, logs, "all");

    return (
        <div className="min-h-screen bg-canvas text-text-primary px-4 py-8">
            <div className="max-w-3xl mx-auto space-y-8">
                {/* Header */}
                <header className="border-b border-border pb-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Task &amp; Analytics
                        </h1>
                        <p className="text-sm text-text-secondary">
                            Modular task engine with real-time metrics
                        </p>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-surface border border-border text-text-secondary">
                        v0.3 History
                    </span>
                </header>

                {/* Stats Overview */}
                <StatsOverview
                    total={stats.total}
                    completed={stats.completed}
                    completionRate={stats.completionRate}
                />

                {/* Error Banner */}
                {error && (
                    <div
                        role="alert"
                        className="bg-danger/10 border border-danger/40 text-danger text-sm px-4 py-3 rounded-lg"
                    >
                        {error}
                    </div>
                )}

                {/* Task Creation Form */}
                <TaskForm onAddTask={addTask} />

                {/* Task List */}
                <section aria-labelledby="tasks-heading" className="space-y-3">
                    <h2
                        id="tasks-heading"
                        className="text-sm font-medium text-text-secondary"
                    >
                        Tasks
                    </h2>

                    <TaskList
                        tasks={tasks}
                        isLoading={isLoading}
                        onToggleTask={toggleTask}
                        onRemoveTask={removeTask}
                    />
                </section>

                {/* Analytics & History */}
                <AnalyticsSection tasks={tasks} logs={logs} />
            </div>
        </div>
    );
}
