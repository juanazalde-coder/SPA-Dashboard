// src/components/TaskForm.jsx
import { useEffect, useRef, useState } from "react";
import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
} from "../constants/taskConstants";

const fieldClass =
    "w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-all duration-200 focus:outline-none focus:border-indigo-400/60 focus:bg-black/60 focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]";

const selectClass =
    "w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 transition-all duration-200 focus:outline-none focus:border-indigo-400/60 cursor-pointer";

export function TaskForm({ onAddTask }) {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
    const [priority, setPriority] = useState(TASK_PRIORITY.MEDIUM);
    const [repeat, setRepeat] = useState(REPEAT_FREQUENCY.NONE);
    const [scheduledTime, setScheduledTime] = useState("");
    const [validationError, setValidationError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const titleInputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            titleInputRef.current?.focus();
        }
    }, [isOpen]);

    function handleClose() {
        setIsOpen(false);
        setValidationError("");
    }

    async function handleSubmit(e) {
        e.preventDefault();
        const cleanTitle = title.trim();

        if (!cleanTitle) {
            setValidationError("Enter a task title first.");
            titleInputRef.current?.focus();
            return;
        }

        setValidationError("");
        setIsSubmitting(true);

        try {
            await onAddTask({
                title: cleanTitle,
                category,
                priority,
                repeat,
                scheduledTime: scheduledTime || null,
            });

            setTitle("");
            setScheduledTime("");
            setIsOpen(false);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="w-full glass-surface rounded-2xl px-4 py-3.5 flex items-center justify-center gap-2.5 text-sm font-medium text-slate-200 hover:text-white cursor-pointer group"
            >
                <span className="h-6 w-6 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center text-sm font-semibold group-hover:scale-105 transition-transform">
                    +
                </span>
                <span>Add New Task</span>
            </button>
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            onKeyDown={(e) => {
                if (e.key === "Escape") handleClose();
            }}
            noValidate
            className="animate-task-in glass-surface rounded-2xl p-5 space-y-4"
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="h-5 w-5 rounded-md bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center text-xs">
                        +
                    </span>
                    <label
                        htmlFor="task-title"
                        className="text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                    >
                        New Task
                    </label>
                </div>
                {validationError && (
                    <span role="alert" className="text-xs text-rose-400">
                        {validationError}
                    </span>
                )}
            </div>

            <input
                ref={titleInputRef}
                id="task-title"
                type="text"
                placeholder="e.g., Practice algorithms for 45 mins"
                value={title}
                onChange={(e) => {
                    setTitle(e.target.value);
                    if (validationError && e.target.value.trim()) {
                        setValidationError("");
                    }
                }}
                className={`${fieldClass} ${
                    validationError ? "border-rose-500/60" : ""
                }`}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                    <label
                        htmlFor="task-category"
                        className="block text-[11px] text-slate-400 mb-1.5"
                    >
                        Category
                    </label>
                    <select
                        id="task-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={selectClass}
                    >
                        {DEFAULT_CATEGORIES.map((cat) => (
                            <option
                                key={cat}
                                value={cat}
                                className="bg-slate-900"
                            >
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="task-priority"
                        className="block text-[11px] text-slate-400 mb-1.5"
                    >
                        Priority
                    </label>
                    <select
                        id="task-priority"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className={selectClass}
                    >
                        {Object.values(TASK_PRIORITY).map((prio) => (
                            <option
                                key={prio}
                                value={prio}
                                className="bg-slate-900"
                            >
                                {prio}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="task-repeat"
                        className="block text-[11px] text-slate-400 mb-1.5"
                    >
                        Repeat
                    </label>
                    <select
                        id="task-repeat"
                        value={repeat}
                        onChange={(e) => setRepeat(e.target.value)}
                        className={selectClass}
                    >
                        {Object.values(REPEAT_FREQUENCY).map((freq) => (
                            <option
                                key={freq}
                                value={freq}
                                className="bg-slate-900"
                            >
                                {freq}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="task-time"
                        className="block text-[11px] text-slate-400 mb-1.5"
                    >
                        Time
                    </label>
                    <input
                        id="task-time"
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className={fieldClass.replace(
                            "py-2.5 text-sm",
                            "py-2 text-xs",
                        )}
                    />
                </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                    type="button"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-glass-primary font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl disabled:opacity-50 cursor-pointer"
                >
                    {isSubmitting ? "Adding..." : "Add Task"}
                </button>
            </div>
        </form>
    );
}
