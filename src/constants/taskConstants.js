export const TASK_STATUS = Object.freeze({
    PENDING: "pending",
    COMPLETED: "completed",
});

export const TASK_PRIORITY = Object.freeze({
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    MANDATORY: "Mandatory",
});

export const REPEAT_FREQUENCY = Object.freeze({
    NONE: "none",
    DAILY: "daily",
    WEEKLY: "weekly",
    MONTHLY: "monthly",
    YEARLY: "yearly",
});

export const DEFAULT_CATEGORIES = Object.freeze([
    "Study",
    "Work",
    "Health",
    "Personal",
    "Home",
    "Hygiene",
    "Social",
]);

export const STORAGE_KEY = "task_analytics_spa_tasks_v1";
