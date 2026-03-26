import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import Layout from '../../components/Layout';

const statusColors = {
  present: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/20', label: 'Present' },
  late: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/20', label: 'Late' },
  absent: { bg: 'bg-dk-elevated', text: 'text-dk-muted', border: 'border-dk-border', label: 'Absent' },
  suspicious: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20', label: 'Suspicious' },
};

export default function AttendanceSheet() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadAttendance();
    // Poll every 5 seconds if session is active
    const interval = setInterval(loadAttendance, 5000);
    return () => clearInterval(interval);
  }, [sessionId]);

  const loadAttendance = async () => {
    try {
      const result = await api.getSessionAttendance(sessionId);
      setData(result);
    } catch (err) {
      setError('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.exportCSV(sessionId);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${sessionId.slice(0, 8)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleCloseSession = async () => {
    try {
      await api.closeSession(sessionId);
      loadAttendance();
    } catch (err) {
      setError('Failed to close session');
    }
  };

  const handleUpdateStatus = async (recordId, newStatus) => {
    try {
      await api.updateRecord(recordId, newStatus);
      loadAttendance();
    } catch (err) {
      setError('Failed to update status');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-dk-border border-t-apple-blue rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  if (!data) {
    return (
      <Layout>
        <div className="text-center py-20">
          <p className="text-dk-subtle">Session not found</p>
        </div>
      </Layout>
    );
  }

  const { session, records, summary } = data;

  return (
    <Layout>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/professor')}
          className="text-sm text-apple-blue hover:text-blue-600 mb-3 inline-flex items-center gap-1 transition-colors duration-150"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Dashboard
        </button>
        <h2 className="text-2xl font-semibold text-dk-text tracking-tight">
          {session.subjectName}
        </h2>
        <p className="text-sm text-dk-muted mt-0.5">
          {session.subjectCode} · {new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>

        {session.isActive && (
          <div className="flex items-center gap-2 mt-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-sm text-green-400 font-medium">Session Active</span>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 text-red-400 text-sm px-4 py-3 rounded-apple border border-red-500/20 mb-4">
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-2 mb-6">
        {[
          { label: 'Present', value: summary.present, color: 'text-green-400' },
          { label: 'Late', value: summary.late, color: 'text-yellow-400' },
          { label: 'Absent', value: summary.absent, color: 'text-dk-muted' },
          { label: 'Flagged', value: summary.suspicious, color: 'text-red-400' },
        ].map((item) => (
          <div key={item.label} className="bg-dk-card rounded-apple border border-dk-border p-3 text-center">
            <p className={`text-xl font-semibold ${item.color}`}>{item.value}</p>
            <p className="text-xs text-dk-subtle mt-0.5">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mb-6">
        {session.isActive && (
          <button
            onClick={handleCloseSession}
            className="flex-1 h-11 bg-dk-elevated text-dk-text text-sm font-medium rounded-apple hover:bg-dk-separator transition-colors duration-150"
          >
            Close Session
          </button>
        )}
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex-1 h-11 bg-dk-card text-dk-text text-sm font-medium rounded-apple border border-dk-border hover:bg-dk-elevated disabled:opacity-50 transition-colors duration-150"
        >
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {/* Student list */}
      <div className="space-y-2">
        {records.map((record) => {
          const style = statusColors[record.status];
          return (
            <div
              key={record.id}
              className="bg-dk-card rounded-apple border border-dk-border p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-dk-text truncate">
                    {record.studentName}
                  </p>
                  <p className="text-xs text-dk-subtle truncate mt-0.5">
                    {record.studentEmail}
                  </p>
                  {record.flagReason && (
                    <p className="text-xs text-red-400 mt-1">
                      ⚠ {record.flagReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-3">
                  {record.status === 'suspicious' ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleUpdateStatus(record.id, 'present')}
                        className="h-8 px-3 text-xs font-medium text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg hover:bg-green-500/20 transition-colors duration-150"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(record.id, 'absent')}
                        className="h-8 px-3 text-xs font-medium text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors duration-150"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${style.bg} ${style.text} ${style.border} border`}>
                      {style.label}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {records.length === 0 && (
          <div className="text-center py-12">
            <p className="text-dk-subtle text-sm">No attendance records yet.</p>
            <p className="text-dk-subtle text-xs mt-1">Students will appear here as they scan the QR code.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
