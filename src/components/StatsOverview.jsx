// src/components/StatsOverview.jsx
export function StatsOverview({ total, completed, completionRate }) {
    return (
        <section
            aria-label="Task statistics"
            className="grid grid-cols-3 gap-4"
        >
            <div className="bg-surface border border-border rounded-lg p-4">
                <p className="text-xs uppercase tracking-wider text-text-secondary">
                    Total Tasks
                </p>
                <p className="text-2xl font-semibold mt-1 text-text-primary">
                    {total}
                </p>
            </div>

            <div className="bg-surface border border-border rounded-lg p-4">
                <p className="text-xs uppercase tracking-wider text-text-secondary">
                    Completed
                </p>
                <p className="text-2xl font-semibold mt-1 text-success">
                    {completed}
                </p>
            </div>

            <div className="bg-surface border border-border rounded-lg p-4">
                <p className="text-xs uppercase tracking-wider text-text-secondary">
                    Completion Rate
                </p>
                <p className="text-2xl font-semibold mt-1 text-warning">
                    {completionRate}%
                </p>
            </div>
        </section>
    );
}
