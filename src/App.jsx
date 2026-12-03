// src/App.jsx
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useTasks } from "./hooks/useTasks";
import { MainLayout } from "./layouts/MainLayout";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { TasksPage } from "./pages/TasksPage";

export default function App() {
    const {
        tasks,
        logs,
        isLoading,
        error,
        addTask,
        toggleTask,
        toggleLogForDate,
        updateTask,
        removeTask,
        clearLogs,
    } = useTasks();

    return (
        <BrowserRouter>
            <Routes>
                <Route element={<MainLayout />}>
                    <Route
                        path="/"
                        element={
                            <TasksPage
                                tasks={tasks}
                                logs={logs}
                                isLoading={isLoading}
                                error={error}
                                addTask={addTask}
                                toggleTask={toggleTask}
                                updateTask={updateTask}
                                removeTask={removeTask}
                            />
                        }
                    />
                    <Route
                        path="/analytics"
                        element={
                            <AnalyticsPage
                                tasks={tasks}
                                logs={logs}
                                onClearLogs={clearLogs}
                                onToggleLogForDate={toggleLogForDate}
                            />
                        }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
