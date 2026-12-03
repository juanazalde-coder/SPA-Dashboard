// src/components/TaskList.jsx
import { useState } from "react";
import { TaskItem } from "./TaskItem";

export function TaskList({
    tasks,
    isLoading,
    onToggleTask,
    onUpdateTask,
    onRemoveTask,
}) {
    // null | { type: "edit", taskId } | { type: "popover", taskId, field }
    const [activeOverlay, setActiveOverlay] = useState(null);

    function handleOverlayChange(nextOverlay) {
        setActiveOverlay((prev) => {
            if (!nextOverlay) {
                return null;
            }

            if (
                prev &&
                prev.type === nextOverlay.type &&
                prev.taskId === nextOverlay.taskId &&
                prev.field === nextOverlay.field
            ) {
                return null;
            }

            return nextOverlay;
        });
    }

    if (isLoading) {
        return (
            <div className="glass-surface rounded-2xl py-12 text-center">
                <p className="text-sm text-zinc-400 animate-pulse">
                    Loading tasks...
                </p>
            </div>
        );
    }

    if (tasks.length === 0) {
        return (
            <div className="glass-surface rounded-2xl py-14 px-6 text-center space-y-2">
                <div className="mx-auto h-10 w-10 rounded-full bg-white/6 border border-white/10 flex items-center justify-center text-zinc-300 text-sm">
                    ✦
                </div>
                <p className="text-sm font-medium text-zinc-200">
                    Nothing to show here
                </p>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                    Switch status filters below or add a new task above to keep
                    your flow moving.
                </p>
            </div>
        );
    }

    return (
        <ul className="space-y-2.5">
            {tasks.map((task) => {
                const isEditingThis =
                    activeOverlay?.type === "edit" &&
                    activeOverlay?.taskId === task.id;

                const activePopoverField =
                    activeOverlay?.type === "popover" &&
                    activeOverlay?.taskId === task.id
                        ? activeOverlay.field
                        : null;

                return (
                    <TaskItem
                        key={task.id}
                        task={task}
                        isEditing={isEditingThis}
                        activePopoverField={activePopoverField}
                        onRequestEdit={() =>
                            handleOverlayChange({
                                type: "edit",
                                taskId: task.id,
                            })
                        }
                        onCloseEdit={() => handleOverlayChange(null)}
                        onRequestPopover={(field) =>
                            handleOverlayChange({
                                type: "popover",
                                taskId: task.id,
                                field,
                            })
                        }
                        onClosePopover={() => handleOverlayChange(null)}
                        onToggleTask={onToggleTask}
                        onUpdateTask={onUpdateTask}
                        onRemoveTask={onRemoveTask}
                    />
                );
            })}
        </ul>
    );
}
