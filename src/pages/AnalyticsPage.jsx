import { AnalyticsSection } from "../components/AnalyticsSection";

export function AnalyticsPage({ tasks, logs, onClearLogs }) {
    return (
        <AnalyticsSection tasks={tasks} logs={logs} onClearLogs={onClearLogs} />
    );
}
