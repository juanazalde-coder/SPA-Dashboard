import { STORAGE_KEY } from "../constants/taskConstants";

const LOGS_STORAGE_KEY = "task_engine_completion_logs_v1";

export async function getTasks() {
    try {
        const rawData = localStorage.getItem(STORAGE_KEY);
        if (!rawData) return [];

        const parsedData = JSON.parse(rawData);
        return Array.isArray(parsedData) ? parsedData : [];
    } catch (error) {
        console.error("Failed to load tasks from storage:", error);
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

export async function loadCompletionLogs() {
    try {
        const raw = localStorage.getItem(LOGS_STORAGE_KEY);
        if (!raw) return [];

        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Failed to load completion logs:", error);
        return [];
    }
}

export async function saveCompletionLogs(logs) {
    try {
        if (!Array.isArray(logs)) {
            throw new Error("Expected an array of completion logs to save.");
        }

        localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    } catch (error) {
        console.error("Failed to save completion logs:", error);
        throw error;
    }
}
