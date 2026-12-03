// src/hooks/useTasks.js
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
    resetExpiredRecurringTasks,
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

                const { tasks: normalizedTasks, changed } =
                    resetExpiredRecurringTasks(storedTasks);

                if (!isMounted) return;
                setTasks(normalizedTasks);
                setLogs(storedLogs);

                if (changed) {
                    await saveTasks(normalizedTasks);
                }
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

    useEffect(() => {
        function handleVisibilityChange() {
            if (document.visibilityState !== "visible") return;

            setTasks((prevTasks) => {
                const { tasks: normalizedTasks, changed } =
                    resetExpiredRecurringTasks(prevTasks);

                if (changed) {
                    saveTasks(normalizedTasks).catch((err) => {
                        console.error(
                            "Failed to save reset recurring tasks:",
                            err,
                        );
                    });
                    return normalizedTasks;
                }

                return prevTasks;
            });
        }

        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () =>
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange,
            );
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

    async function toggleLogForDate(taskId, targetDateKey) {
        if (!taskId || !targetDateKey) return;

        const todayKey = getLocalDateKey();
        if (targetDateKey > todayKey) return;

        const targetTask = tasks.find((task) => task.id === taskId);
        if (!targetTask) return;

        if (targetTask.createdAt) {
            const createdKey = getLocalDateKey(new Date(targetTask.createdAt));
            if (targetDateKey < createdKey) return;
        }

        try {
            setError(null);

            const hasLogOnDate = logs.some(
                (log) => log.taskId === taskId && log.dateKey === targetDateKey,
            );

            const updatedLogs = hasLogOnDate
                ? logs.filter(
                      (log) =>
                          !(
                              log.taskId === taskId &&
                              log.dateKey === targetDateKey
                          ),
                  )
                : [
                      {
                          ...createCompletionLog(targetTask),
                          dateKey: targetDateKey,
                      },
                      ...logs,
                  ];

            setLogs(updatedLogs);

            if (targetDateKey === todayKey) {
                const shouldBeCompleted = !hasLogOnDate;
                const isCurrentlyCompleted =
                    targetTask.status === TASK_STATUS.COMPLETED;
                const updatedTasks =
                    shouldBeCompleted !== isCurrentlyCompleted
                        ? toggleTaskStatus(tasks, taskId)
                        : tasks;

                setTasks(updatedTasks);
                await Promise.all([
                    saveTasks(updatedTasks),
                    saveCompletionLogs(updatedLogs),
                ]);
            } else {
                await saveCompletionLogs(updatedLogs);
            }
        } catch (err) {
            setError(err.message || "Failed to update history log.");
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
        toggleLogForDate,
        updateTask,
        removeTask,
        clearLogs,
    };
}
