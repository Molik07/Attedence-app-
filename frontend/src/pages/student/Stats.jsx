import { useState, useEffect } from 'react';
import { api } from '../../api';
import Layout from '../../components/Layout';

export default function Stats() {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStudentStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const getPercentageColor = (pct) => {
    if (pct >= 75) return 'text-green-400';
    if (pct >= 50) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getBarColor = (pct) => {
    if (pct >= 75) return 'bg-green-500';
    if (pct >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-dk-text tracking-tight">
          Attendance
        </h2>
        <p className="text-sm text-dk-muted mt-0.5">
          Your attendance percentage per subject
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-dk-border border-t-apple-blue rounded-full animate-spin" />
        </div>
      ) : stats.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-dk-subtle text-base">No attendance data yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {stats.map((subject) => (
            <div
              key={subject.subjectId}
              className="bg-dk-card rounded-apple-lg border border-dk-border p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold text-dk-text truncate">
                    {subject.subjectName}
                  </h3>
                  <p className="text-sm text-dk-muted mt-0.5">
                    {subject.subjectCode}
                  </p>
                </div>
                <span className={`text-2xl font-semibold tabular-nums ${getPercentageColor(subject.percentage)}`}>
                  {subject.percentage}%
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-1.5 bg-dk-border rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${getBarColor(subject.percentage)}`}
                  style={{ width: `${subject.percentage}%` }}
                />
              </div>

              {/* Breakdown */}
              <div className="flex items-center gap-4 text-xs text-dk-muted">
                <span>{subject.totalSessions} total sessions</span>
                <span className="text-green-400">{subject.present} present</span>
                <span className="text-yellow-400">{subject.late} late</span>
                <span className="text-dk-muted">{subject.absent} absent</span>
              </div>
            </div>
          ))}

          {/* Overall */}
          {stats.length > 0 && (
            <div className="bg-dk-elevated rounded-apple-lg border border-dk-border p-5 mt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-dk-text-secondary">Overall Attendance</span>
                <span className={`text-xl font-semibold tabular-nums ${getPercentageColor(
                  Math.round(stats.reduce((a, s) => a + s.percentage, 0) / stats.length)
                )}`}>
                  {Math.round(stats.reduce((a, s) => a + s.percentage, 0) / stats.length)}%
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
