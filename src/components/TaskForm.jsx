// src/components/TaskForm.jsx
import { useState } from "react";
import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
} from "../constants/taskConstants";

export function TaskForm({ onAddTask }) {
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
    const [priority, setPriority] = useState(TASK_PRIORITY.MEDIUM);
    const [repeat, setRepeat] = useState(REPEAT_FREQUENCY.NONE);
    const [scheduledTime, setScheduledTime] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        const cleanTitle = title.trim();
        if (!cleanTitle) return;

        await onAddTask({
            title: cleanTitle,
            category,
            priority,
            repeat,
            scheduledTime: scheduledTime || null,
        });

        setTitle("");
        setScheduledTime("");
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-surface border border-border rounded-lg p-4 space-y-4"
        >
            <div>
                <label
                    htmlFor="task-title"
                    className="block text-xs text-text-secondary mb-1"
                >
                    Task Title
                </label>
                <input
                    id="task-title"
                    type="text"
                    placeholder="e.g., Practice algorithms for 45 mins"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-canvas border border-border rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-text-secondary"
                />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                    <label
                        htmlFor="task-category"
                        className="block text-xs text-text-secondary mb-1"
                    >
                        Category
                    </label>
                    <select
                        id="task-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full bg-canvas border border-border rounded px-2.5 py-2 text-sm text-text-primary focus:outline-none focus:border-text-secondary"
                    >
                        {DEFAULT_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="task-priority"
                        className="block text-xs text-text-secondary mb-1"
                    >
                        Priority
                    </label>
                    <select
                        id="task-priority"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className="w-full bg-canvas border border-border rounded px-2.5 py-2 text-sm text-text-primary focus:outline-none focus:border-text-secondary"
                    >
                        {Object.values(TASK_PRIORITY).map((prio) => (
                            <option key={prio} value={prio}>
                                {prio}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="task-repeat"
                        className="block text-xs text-text-secondary mb-1"
                    >
                        Repeat
                    </label>
                    <select
                        id="task-repeat"
                        value={repeat}
                        onChange={(e) => setRepeat(e.target.value)}
                        className="w-full bg-canvas border border-border rounded px-2.5 py-2 text-sm text-text-primary focus:outline-none focus:border-text-secondary"
                    >
                        {Object.values(REPEAT_FREQUENCY).map((freq) => (
                            <option key={freq} value={freq}>
                                {freq}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="task-time"
                        className="block text-xs text-text-secondary mb-1"
                    >
                        Time
                    </label>
                    <input
                        id="task-time"
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full bg-canvas border border-border rounded px-2.5 py-2 text-sm text-text-primary focus:outline-none focus:border-text-secondary"
                    />
                </div>
            </div>

            <button
                type="submit"
                className="bg-accent text-accent-contrast font-medium text-sm px-4 py-2 rounded hover:opacity-90 transition-opacity cursor-pointer"
            >
                Add Task
            </button>
        </form>
    );
}
