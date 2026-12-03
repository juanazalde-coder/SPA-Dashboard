import { useEffect, useState } from "react";
import { TASK_STATUS } from "../constants/taskConstants";
import {
    getTasks,
    loadCompletionLogs,
    saveCompletionLogs,
    saveTasks,
} from "../services/taskService";
import {
    createCompletionLog,
    createTask,
    deleteTask,
    editTask,
    getLocalDateKey,
    toggleTaskStatus,
} from "../utils/taskHelpers";

export function useTasks() {
    const [tasks, setTasks] = useState([]);
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function init() {
            try {
                setIsLoading(true);
                setError(null);

                const [storedTasks, storedLogs] = await Promise.all([
                    getTasks(),
                    loadCompletionLogs(),
                ]);

                if (!isMounted) return;
                setTasks(storedTasks);
                setLogs(storedLogs);
            } catch (err) {
                if (!isMounted) return;
                setError("Failed to load tasks or history.");
                console.error(err);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        }

        init();

        return () => {
            isMounted = false;
        };
    }, []);

    async function addTask(taskInput) {
        try {
            setError(null);
            const newTask = createTask(taskInput);
            const updatedTasks = [newTask, ...tasks];

            setTasks(updatedTasks);
            await saveTasks(updatedTasks);
        } catch (err) {
            setError(err.message || "Failed to add task.");
            console.error(err);
        }
    }

    async function updateTask(taskId, updatedFields) {
        try {
            setError(null);
            const updatedTasks = editTask(tasks, taskId, updatedFields);
            const editedTask = updatedTasks.find((t) => t.id === taskId);

            const todayKey = getLocalDateKey();
            const updatedLogs = editedTask
                ? logs.map((log) => {
                      if (log.taskId !== taskId || log.dateKey !== todayKey) {
                          return log;
                      }
                      return {
                          ...log,
                          taskTitle: editedTask.title,
                          category: editedTask.category,
                          priority: editedTask.priority,
                          repeat: editedTask.repeat,
                      };
                  })
                : logs;

            setTasks(updatedTasks);
            setLogs(updatedLogs);

            await Promise.all([
                saveTasks(updatedTasks),
                saveCompletionLogs(updatedLogs),
            ]);
        } catch (err) {
            setError(err.message || "Failed to update task.");
            console.error(err);
        }
    }

    async function toggleTask(taskId) {
        const targetTask = tasks.find((task) => task.id === taskId);
        if (!targetTask) return;

        const willComplete = targetTask.status !== TASK_STATUS.COMPLETED;
        const todayKey = getLocalDateKey();

        try {
            setError(null);

            const updatedTasks = toggleTaskStatus(tasks, taskId);
            const updatedLogs = willComplete
                ? [createCompletionLog(targetTask), ...logs]
                : logs.filter(
                      (log) =>
                          !(log.taskId === taskId && log.dateKey === todayKey),
                  );

            setTasks(updatedTasks);
            setLogs(updatedLogs);

            await Promise.all([
                saveTasks(updatedTasks),
                saveCompletionLogs(updatedLogs),
            ]);
        } catch (err) {
            setError(err.message || "Failed to toggle task.");
            console.error(err);
        }
    }

    async function removeTask(taskId) {
        try {
            setError(null);
            const updatedTasks = deleteTask(tasks, taskId);

            setTasks(updatedTasks);
            await saveTasks(updatedTasks);
        } catch (err) {
            setError(err.message || "Failed to remove task.");
            console.error(err);
        }
    }

    async function clearLogs() {
        try {
            setError(null);
            setLogs([]);
            await saveCompletionLogs([]);
        } catch (err) {
            setError(err.message || "Failed to clear history.");
            console.error(err);
        }
    }

    return {
        tasks,
        logs,
        isLoading,
        error,
        addTask,
        toggleTask,
        updateTask,
        removeTask,
        clearLogs,
    };
}
