// src/components/TaskItem.jsx
import { REPEAT_FREQUENCY, TASK_STATUS } from "../constants/taskConstants";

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

export function TaskItem({ task, onToggleTask, onRemoveTask }) {
    const isDone = task.status === TASK_STATUS.COMPLETED;
    const priorityDot = getPriorityDot(task.priority, isDone);

    const circleClass = isDone
        ? "bg-white border-white text-zinc-950"
        : "border-white/75 bg-white/[0.04] hover:border-white hover:bg-white/[0.12]";

    return (
        <li className="animate-task-in group glass-surface rounded-2xl px-4 py-3.5 flex items-center justify-between gap-4 hover:-translate-y-0.5">
            {/* Izquierda: Checkbox blanco uniforme + Título + Pills limpias */}
            <div className="flex items-center gap-3.5 min-w-0">
                <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Mark "${task.title}" as ${isDone ? "pending" : "completed"}`}
                    onClick={() => onToggleTask(task.id)}
                    className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${circleClass}`}
                >
                    {isDone && (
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

                <div className="min-w-0 space-y-1.5">
                    <p
                        className={`text-sm sm:text-[15px] font-medium leading-snug break-words transition-colors ${
                            isDone
                                ? "line-through text-zinc-500"
                                : "text-zinc-100"
                        }`}
                    >
                        {task.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-zinc-200 font-medium">
                            {task.category}
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-zinc-300 capitalize">
                            <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full ${priorityDot}`}
                            />
                            {task.priority}
                        </span>

                        {task.repeat &&
                            task.repeat !== REPEAT_FREQUENCY.NONE && (
                                <span className="sm:hidden px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-zinc-400 capitalize">
                                    ↻ {task.repeat}
                                </span>
                            )}

                        {task.scheduledTime && (
                            <span className="sm:hidden px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 font-mono text-zinc-200">
                                {task.scheduledTime}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Derecha: Metadata temporal + Delete */}
            <div className="flex items-center gap-2.5 shrink-0">
                <div className="hidden sm:flex items-center gap-2 text-[11px]">
                    {task.repeat && task.repeat !== REPEAT_FREQUENCY.NONE && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-zinc-400 capitalize">
                            ↻ {task.repeat}
                        </span>
                    )}

                    {task.scheduledTime && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 font-mono text-zinc-200">
                            {task.scheduledTime}
                        </span>
                    )}
                </div>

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
