import { STORAGE_KEY } from "../constants/taskConstants";

export async function getTasks() {
    try {
        const rawData = localStorage.getItem(STORAGE_KEY);

        if (!rawData) {
            return [];
        }
        const parsedData = JSON.parse(rawData);

        return Array.isArray(parsedData) ? parsedData : [];
    } catch (error) {
        console.error("Failed to load tasks from storage: ", error);
        return [];
    }
}

export async function saveTasks(tasks) {
    try {
        if (!Array.isArray(tasks)) {
            throw new Error("Expected an array of tasks to save.");
        }

        const serializedData = JSON.stringify(tasks);
        localStorage.setItem(STORAGE_KEY, serializedData);
    } catch (error) {
        console.error("Failed to save tasks to storage.", error);
        throw error;
    }
}
