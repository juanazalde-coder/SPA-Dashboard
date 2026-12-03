// src/pages/AnalyticsPage.jsx
import { AnalyticsSection } from "../components/AnalyticsSection";

export function AnalyticsPage({
    tasks,
    logs,
    onClearLogs,
    onToggleLogForDate,
}) {
    return (
        <div className="space-y-6">
            <AnalyticsSection
                tasks={tasks}
                logs={logs}
                onClearLogs={onClearLogs}
                onToggleLogForDate={onToggleLogForDate}
            />
        </div>
    );
}
