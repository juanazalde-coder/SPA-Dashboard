import { useEffect, useState } from "react";
import { getTasks, saveTasks } from "../services/taskService";
import { createTask, deleteTask, toggleTaskStatus } from "../utils/taskHelpers";

export function useTasks() {
    const [tasks, setTasks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function loadInitialTasks() {
            try {
                setIsLoading(true);
                setError(null);

                const storedTasks = await getTasks();

                if (isMounted) {
                    setTasks(storedTasks);
                }
            } catch (err) {
                if (isMounted) {
                    setError("Could not load tasks.");
                    console.error(err);
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadInitialTasks();

        return () => {
            isMounted = false;
        };
    }, []);

    async function persistAndUpdate(updaterFn) {
        try {
            setError(null);
            const updatedTasks = updaterFn(tasks);
            setTasks(updatedTasks);
            await saveTasks(updatedTasks);
        } catch (err) {
            setError(err.message || "Failed to update tasks.");
            console.error(err);
        }
    }

    async function addTask(taskInput) {
        await persistAndUpdate((currentTasks) => {
            const newTask = createTask(taskInput);
            return [newTask, ...currentTasks];
        });
    }

    async function toggleTask(taskId) {
        await persistAndUpdate((currentTasks) =>
            toggleTaskStatus(currentTasks, taskId),
        );
    }

    async function removeTask(taskId) {
        await persistAndUpdate((currentTasks) =>
            deleteTask(currentTasks, taskId),
        );
    }

    return {
        tasks,
        isLoading,
        error,
        addTask,
        toggleTask,
        removeTask,
    };
}
