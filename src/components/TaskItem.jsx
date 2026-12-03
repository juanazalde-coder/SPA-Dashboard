// src/components/TaskItem.jsx
import { useEffect, useRef, useState } from "react";
import {
    DEFAULT_CATEGORIES,
    REPEAT_FREQUENCY,
    TASK_PRIORITY,
    TASK_STATUS,
} from "../constants/taskConstants";

const PRIORITY_OPTIONS = Object.values(TASK_PRIORITY);
const REPEAT_OPTIONS = Object.values(REPEAT_FREQUENCY);

const editInputClass =
    "w-full bg-black/45 border border-white/15 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 transition-all duration-200 focus:outline-none focus:border-white/35 focus:bg-black/65";

const editSelectClass =
    "w-full bg-black/45 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-zinc-200 transition-all duration-200 focus:outline-none focus:border-white/35 cursor-pointer";

function getPriorityDot(priority, isDone) {
    if (isDone) {
        return "bg-emerald-400";
    }

    const normalized = String(priority || "").toLowerCase();

    if (
        normalized === "high" ||
        normalized === "mandatory" ||
        normalized === "urgent"
    ) {
        return "bg-rose-400";
    }

    if (normalized === "low" || normalized === "optional") {
        return "bg-sky-400";
    }

    return "bg-amber-400";
}

function ChevronMini({ isOpen = false }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className={`h-2.5 w-2.5 stroke-current fill-none opacity-65 transition-transform duration-150 ${
                isOpen ? "rotate-180" : ""
            }`}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <polyline points="2.5 4.5 6 8 9.5 4.5" />
        </svg>
    );
}

function QuickFieldPopover({
    label,
    value,
    options,
    isOpen,
    onToggle,
    onClose,
    onSelect,
    triggerClassName = "",
    menuAlignClass = "left-0",
    renderLeading,
    formatOption = (opt) => opt,
}) {
    const wrapperRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;

        function handleOutsideMouseDown(e) {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                onClose?.();
            }
        }

        function handleKeyDown(e) {
            if (e.key === "Escape") {
                e.stopPropagation();
                onClose?.();
            }
        }

        document.addEventListener("mousedown", handleOutsideMouseDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutsideMouseDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, onClose]);

    async function handlePick(option) {
        onClose?.();
        if (option !== value && onSelect) {
            await onSelect(option);
        }
    }

    return (
        <div ref={wrapperRef} className="relative inline-block">
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={`${label}: ${value}`}
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle?.();
                }}
                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${triggerClassName}`}
            >
                {renderLeading?.(value)}
                <span className="capitalize">{formatOption(value)}</span>
                <ChevronMini isOpen={isOpen} />
            </button>

            {isOpen && (
                <div
                    role="listbox"
                    aria-label={label}
                    className={`absolute ${menuAlignClass} top-full mt-1.5 z-50 min-w-34 rounded-xl bg-zinc-950 border border-white/15 p-1 shadow-2xl`}
                >
                    {options.map((opt) => {
                        const selected = opt === value;
                        return (
                            <button
                                key={opt}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handlePick(opt);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs capitalize transition-colors cursor-pointer ${
                                    selected
                                        ? "bg-white/15 text-white font-medium"
                                        : "text-zinc-300 hover:bg-white/8 hover:text-white"
                                }`}
                            >
                                <span className="inline-flex items-center gap-1.5 truncate">
                                    {renderLeading?.(opt)}
                                    <span className="truncate">
                                        {formatOption(opt)}
                                    </span>
                                </span>
                                {selected && (
                                    <span
                                        aria-hidden="true"
                                        className="text-[11px] text-white"
                                    >
                                        ✓
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function TaskItem({
    task,
    isEditing = false,
    activePopoverField = null,
    onRequestEdit,
    onCloseEdit,
    onRequestPopover,
    onClosePopover,
    onToggleTask,
    onUpdateTask,
    onRemoveTask,
}) {
    const isDone = task.status === TASK_STATUS.COMPLETED;
    const currentCategory = task.category || DEFAULT_CATEGORIES[0];
    const currentPriority = task.priority || TASK_PRIORITY.MEDIUM;
    const currentRepeat = task.repeat || REPEAT_FREQUENCY.NONE;

    const hasOpenPopover = Boolean(activePopoverField);

    const [title, setTitle] = useState(task.title);
    const [category, setCategory] = useState(currentCategory);
    const [priority, setPriority] = useState(currentPriority);
    const [repeat, setRepeat] = useState(currentRepeat);
    const [scheduledTime, setScheduledTime] = useState(
        task.scheduledTime || "",
    );
    const [validationError, setValidationError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [isCompletingFeedback, setIsCompletingFeedback] = useState(false);

    const formRef = useRef(null);
    const editTitleRef = useRef(null);
    const editTriggerRef = useRef(null);
    const completeTimerRef = useRef(null);
    const isSubmittingRef = useRef(false);
    const wasEditingRef = useRef(false);
    const commitSaveRef = useRef(null);
    const cancelEditRef = useRef(null);
    const draftRef = useRef({
        title: task.title,
        category: currentCategory,
        priority: currentPriority,
        repeat: currentRepeat,
        scheduledTime: task.scheduledTime || "",
    });

    draftRef.current = {
        title,
        category,
        priority,
        repeat,
        scheduledTime,
    };

    useEffect(() => {
        return () => {
            if (completeTimerRef.current) {
                clearTimeout(completeTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (isEditing && !wasEditingRef.current) {
            setTitle(task.title);
            setCategory(task.category || DEFAULT_CATEGORIES[0]);
            setPriority(task.priority || TASK_PRIORITY.MEDIUM);
            setRepeat(task.repeat || REPEAT_FREQUENCY.NONE);
            setScheduledTime(task.scheduledTime || "");
            setValidationError("");
            isSubmittingRef.current = false;

            requestAnimationFrame(() => {
                editTitleRef.current?.focus();
                editTitleRef.current?.select();
            });
        }

        if (!isEditing && wasEditingRef.current && !isSubmittingRef.current) {
            const snap = draftRef.current;
            const cleanTitle = snap.title.trim();
            const cleanTime = snap.scheduledTime || null;
            const origTime = task.scheduledTime || null;

            const changed =
                cleanTitle !== task.title ||
                snap.category !== (task.category || DEFAULT_CATEGORIES[0]) ||
                snap.priority !== (task.priority || TASK_PRIORITY.MEDIUM) ||
                snap.repeat !== (task.repeat || REPEAT_FREQUENCY.NONE) ||
                cleanTime !== origTime;

            if (changed && cleanTitle && onUpdateTask) {
                onUpdateTask(task.id, {
                    title: cleanTitle,
                    category: snap.category,
                    priority: snap.priority,
                    repeat: snap.repeat,
                    scheduledTime: cleanTime,
                });
            }
        }

        wasEditingRef.current = isEditing;
    }, [isEditing, task, onUpdateTask]);

    useEffect(() => {
        if (!isEditing) {
            setTitle(task.title);
            setCategory(task.category || DEFAULT_CATEGORIES[0]);
            setPriority(task.priority || TASK_PRIORITY.MEDIUM);
            setRepeat(task.repeat || REPEAT_FREQUENCY.NONE);
            setScheduledTime(task.scheduledTime || "");
            setValidationError("");
        }
    }, [task, isEditing]);

    function resetFields() {
        setTitle(task.title);
        setCategory(task.category || DEFAULT_CATEGORIES[0]);
        setPriority(task.priority || TASK_PRIORITY.MEDIUM);
        setRepeat(task.repeat || REPEAT_FREQUENCY.NONE);
        setScheduledTime(task.scheduledTime || "");
        setValidationError("");
    }

    function hasChanges() {
        const cleanTitle = title.trim();
        const cleanTime = scheduledTime || null;
        const origTime = task.scheduledTime || null;

        return (
            cleanTitle !== task.title ||
            category !== (task.category || DEFAULT_CATEGORIES[0]) ||
            priority !== (task.priority || TASK_PRIORITY.MEDIUM) ||
            repeat !== (task.repeat || REPEAT_FREQUENCY.NONE) ||
            cleanTime !== origTime
        );
    }

    function handleStartEdit() {
        isSubmittingRef.current = false;
        onRequestEdit?.();
    }

    function handleCancelEdit({ restoreFocus = false } = {}) {
        isSubmittingRef.current = true;
        resetFields();
        onCloseEdit?.();

        if (restoreFocus) {
            requestAnimationFrame(() => {
                editTriggerRef.current?.focus();
            });
        }
    }

    async function handleQuickFieldChange(field, nextValue) {
        if (!onUpdateTask) return;
        await onUpdateTask(task.id, { [field]: nextValue });
    }

    function handleToggleClick() {
        if (isDone) {
            onToggleTask(task.id);
            return;
        }

        if (isCompletingFeedback) return;

        setIsCompletingFeedback(true);
        completeTimerRef.current = setTimeout(() => {
            setIsCompletingFeedback(false);
            onToggleTask(task.id);
        }, 240);
    }

    async function commitSave({ restoreFocus = false } = {}) {
        if (isSubmittingRef.current || isSaving) return;

        const cleanTitle = title.trim();

        if (!cleanTitle) {
            setValidationError("Title cannot be empty.");
            editTitleRef.current?.focus();
            return;
        }

        if (!hasChanges()) {
            isSubmittingRef.current = true;
            setValidationError("");
            onCloseEdit?.();
            if (restoreFocus) {
                requestAnimationFrame(() => {
                    editTriggerRef.current?.focus();
                });
            }
            return;
        }

        if (!onUpdateTask) {
            isSubmittingRef.current = true;
            onCloseEdit?.();
            return;
        }

        isSubmittingRef.current = true;
        setValidationError("");
        setIsSaving(true);

        try {
            await onUpdateTask(task.id, {
                title: cleanTitle,
                category,
                priority,
                repeat,
                scheduledTime: scheduledTime || null,
            });
            onCloseEdit?.();
            if (restoreFocus) {
                requestAnimationFrame(() => {
                    editTriggerRef.current?.focus();
                });
            }
        } finally {
            setIsSaving(false);
            isSubmittingRef.current = false;
        }
    }

    commitSaveRef.current = commitSave;
    cancelEditRef.current = handleCancelEdit;

    useEffect(() => {
        if (!isEditing) return;

        function handleOutsideMouseDown(e) {
            if (formRef.current && !formRef.current.contains(e.target)) {
                commitSaveRef.current?.({ restoreFocus: false });
            }
        }

        function handleDocumentKeyDown(e) {
            if (e.key === "Escape") {
                e.preventDefault();
                cancelEditRef.current?.({ restoreFocus: true });
            }
        }

        document.addEventListener("mousedown", handleOutsideMouseDown);
        document.addEventListener("keydown", handleDocumentKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutsideMouseDown);
            document.removeEventListener("keydown", handleDocumentKeyDown);
        };
    }, [isEditing]);

    function handleFormSubmit(e) {
        e.preventDefault();
        commitSave({ restoreFocus: true });
    }

    const visuallyCompleted = isDone || isCompletingFeedback;

    const circleClass = isCompletingFeedback
        ? "bg-emerald-400 border-emerald-300 text-zinc-950 scale-120 ring-4 ring-emerald-400/40"
        : isDone
          ? "bg-white border-white text-zinc-950"
          : "border-white/75 bg-white/4 hover:border-white hover:bg-white/12";

    const rowFeedbackClass = isCompletingFeedback
        ? "border-emerald-400/40 bg-emerald-500/8 opacity-85"
        : "";

    const categoryOptions = DEFAULT_CATEGORIES.includes(currentCategory)
        ? DEFAULT_CATEGORIES
        : [currentCategory, ...DEFAULT_CATEGORIES];

    if (isEditing) {
        return (
            <li className="animate-task-in glass-surface rounded-2xl p-4 border-white/20">
                <form
                    ref={formRef}
                    onSubmit={handleFormSubmit}
                    noValidate
                    className="space-y-3.5"
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                            Edit Task{" "}
                            <span className="font-normal normal-case text-zinc-500">
                                • Click outside to save, Esc to cancel
                            </span>
                        </span>
                        {validationError && (
                            <span
                                role="alert"
                                className="text-xs text-rose-400"
                            >
                                {validationError}
                            </span>
                        )}
                    </div>

                    <input
                        ref={editTitleRef}
                        type="text"
                        value={title}
                        onChange={(e) => {
                            setTitle(e.target.value);
                            if (validationError && e.target.value.trim()) {
                                setValidationError("");
                            }
                        }}
                        placeholder="Task title"
                        className={`${editInputClass} ${
                            validationError ? "border-rose-500/60" : ""
                        }`}
                    />

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                            <label className="block text-[11px] text-zinc-400 mb-1">
                                Category
                            </label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className={editSelectClass}
                            >
                                {categoryOptions.map((cat) => (
                                    <option
                                        key={cat}
                                        value={cat}
                                        className="bg-zinc-900"
                                    >
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] text-zinc-400 mb-1">
                                Priority
                            </label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className={editSelectClass}
                            >
                                {PRIORITY_OPTIONS.map((prio) => (
                                    <option
                                        key={prio}
                                        value={prio}
                                        className="bg-zinc-900"
                                    >
                                        {prio}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] text-zinc-400 mb-1">
                                Repeat
                            </label>
                            <select
                                value={repeat}
                                onChange={(e) => setRepeat(e.target.value)}
                                className={editSelectClass}
                            >
                                {REPEAT_OPTIONS.map((freq) => (
                                    <option
                                        key={freq}
                                        value={freq}
                                        className="bg-zinc-900"
                                    >
                                        {freq}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <div className="flex items-center justify-between gap-1 mb-1">
                                <label className="block text-[11px] text-zinc-400">
                                    Time
                                </label>
                                {scheduledTime && (
                                    <button
                                        type="button"
                                        onClick={() => setScheduledTime("")}
                                        className="text-[11px] text-zinc-400 hover:text-rose-300 transition-colors cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <input
                                type="time"
                                value={scheduledTime}
                                onChange={(e) =>
                                    setScheduledTime(e.target.value)
                                }
                                style={{ colorScheme: "dark" }}
                                className={`${editInputClass} py-1.5 text-xs scheme:dark [&::-webkit-calendar-picker-indicator]:brightness-0 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-80 hover:[&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer`}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() =>
                                handleCancelEdit({ restoreFocus: true })
                            }
                            disabled={isSaving}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="btn-glass-primary px-4 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                            {isSaving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </form>
            </li>
        );
    }

    return (
        <li
            className={`animate-task-in group glass-surface rounded-2xl px-4 py-3.5 flex items-center justify-between gap-4 relative transition-all duration-200 ${rowFeedbackClass} ${
                hasOpenPopover ? "z-40" : "z-0 hover:-translate-y-0.5"
            }`}
        >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <button
                    type="button"
                    role="checkbox"
                    aria-checked={visuallyCompleted}
                    aria-label={`Mark "${task.title}" as ${isDone ? "pending" : "completed"}`}
                    onClick={handleToggleClick}
                    className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${circleClass}`}
                >
                    {visuallyCompleted && (
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 12 12"
                            className="h-3 w-3 stroke-current fill-none"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="2.5 6.5 5 9 9.5 3.5" />
                        </svg>
                    )}
                </button>

                <div className="min-w-0 space-y-1.5 flex-1">
                    <p
                        onClick={handleStartEdit}
                        title="Click to edit task"
                        className={`text-sm sm:text-[15px] font-medium leading-snug wrap-break-word transition-colors cursor-text rounded-md -mx-1 px-1 hover:bg-white/4 ${
                            visuallyCompleted
                                ? "line-through text-zinc-500"
                                : "text-zinc-100"
                        }`}
                    >
                        {task.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <QuickFieldPopover
                            label={`Category for ${task.title}`}
                            value={currentCategory}
                            options={categoryOptions}
                            isOpen={activePopoverField === "category"}
                            onToggle={() => onRequestPopover?.("category")}
                            onClose={onClosePopover}
                            onSelect={(val) =>
                                handleQuickFieldChange("category", val)
                            }
                            triggerClassName="px-2.5 py-0.5 rounded-full bg-white/6 hover:bg-white/11 border border-white/10 hover:border-white/20 text-zinc-200 font-medium"
                        />

                        <QuickFieldPopover
                            label={`Priority for ${task.title}`}
                            value={currentPriority}
                            options={PRIORITY_OPTIONS}
                            isOpen={activePopoverField === "priority"}
                            onToggle={() => onRequestPopover?.("priority")}
                            onClose={onClosePopover}
                            onSelect={(val) =>
                                handleQuickFieldChange("priority", val)
                            }
                            renderLeading={(prio) => (
                                <span
                                    aria-hidden="true"
                                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${getPriorityDot(
                                        prio,
                                        visuallyCompleted,
                                    )}`}
                                />
                            )}
                            triggerClassName="px-2.5 py-0.5 rounded-full bg-white/4 hover:bg-white/10 border border-white/8 hover:border-white/20 text-zinc-300 hover:text-white"
                        />

                        <div className="sm:hidden">
                            <QuickFieldPopover
                                label={`Repeat frequency for ${task.title}`}
                                value={currentRepeat}
                                options={REPEAT_OPTIONS}
                                isOpen={activePopoverField === "repeat"}
                                onToggle={() => onRequestPopover?.("repeat")}
                                onClose={onClosePopover}
                                onSelect={(val) =>
                                    handleQuickFieldChange("repeat", val)
                                }
                                renderLeading={() => (
                                    <span
                                        aria-hidden="true"
                                        className="text-zinc-500"
                                    >
                                        ↻
                                    </span>
                                )}
                                triggerClassName="px-2.5 py-0.5 rounded-full bg-white/4 hover:bg-white/10 border border-white/8 hover:border-white/20 text-zinc-300"
                            />
                        </div>

                        {task.scheduledTime && (
                            <span className="sm:hidden px-2.5 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-zinc-200">
                                {task.scheduledTime}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center gap-2 text-[11px] mr-1">
                    <QuickFieldPopover
                        label={`Repeat frequency for ${task.title}`}
                        value={currentRepeat}
                        options={REPEAT_OPTIONS}
                        menuAlignClass="right-0"
                        isOpen={activePopoverField === "repeat"}
                        onToggle={() => onRequestPopover?.("repeat")}
                        onClose={onClosePopover}
                        onSelect={(val) =>
                            handleQuickFieldChange("repeat", val)
                        }
                        renderLeading={() => (
                            <span aria-hidden="true" className="text-zinc-500">
                                ↻
                            </span>
                        )}
                        triggerClassName="px-2.5 py-1 rounded-lg bg-white/4 hover:bg-white/10 border border-white/8 hover:border-white/20 text-zinc-300"
                    />

                    {task.scheduledTime && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/6 border border-white/10 font-mono text-zinc-200">
                            {task.scheduledTime}
                        </span>
                    )}
                </div>

                <button
                    ref={editTriggerRef}
                    type="button"
                    onClick={handleStartEdit}
                    aria-label={`Edit "${task.title}"`}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 px-2.5 py-1.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-white/8 border border-transparent hover:border-white/15 transition-all duration-200 cursor-pointer"
                >
                    Edit
                </button>

                <button
                    type="button"
                    onClick={() => onRemoveTask(task.id)}
                    aria-label={`Delete "${task.title}"`}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-rose-300 hover:bg-rose-500/15 border border-transparent hover:border-rose-400/25 transition-all duration-200 cursor-pointer"
                >
                    Delete
                </button>
            </div>
        </li>
    );
}
