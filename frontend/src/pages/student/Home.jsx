import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import Layout from '../../components/Layout';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const statusStyles = {
  present: { bg: 'bg-green-500/10', text: 'text-green-400', label: 'Present' },
  late: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', label: 'Late' },
  absent: { bg: 'bg-red-500/10', text: 'text-red-400', label: 'Absent' },
  suspicious: { bg: 'bg-orange-500/10', text: 'text-orange-400', label: 'Under Review' },
};

export default function StudentHome() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const today = new Date();
  const dayName = DAYS[today.getDay()];
  const dateStr = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  useEffect(() => {
    api.getStudentClasses()
      .then(setClasses)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-dk-text tracking-tight">
          {dayName}
        </h2>
        <p className="text-sm text-dk-muted mt-0.5">{dateStr}</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-dk-border border-t-apple-blue rounded-full animate-spin" />
        </div>
      ) : classes.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-dk-subtle text-base">No classes scheduled for today.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls) => {
            const status = cls.attendance_status;
            const style = status ? statusStyles[status] : null;

            return (
              <div
                key={cls.timetable_id}
                className="bg-dk-card rounded-apple-lg border border-dk-border p-5"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-dk-text truncate">
                      {cls.subject_name}
                    </h3>
                    <p className="text-sm text-dk-muted mt-0.5">
                      {cls.subject_code} · {cls.professor_name}
                    </p>
                  </div>
                  {style && (
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${style.bg} ${style.text} ml-3 shrink-0`}>
                      {style.label}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-dk-muted mb-4">
                  <span className="flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {cls.start_time} – {cls.end_time}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 0115 0z" />
                    </svg>
                    {cls.room}
                  </span>
                </div>

                {!status && cls.active_session_id ? (
                  <button
                    onClick={() => navigate('/student/scan')}
                    className="w-full h-11 bg-apple-blue text-white text-sm font-medium rounded-apple hover:bg-blue-600 active:bg-blue-700 transition-colors duration-150"
                  >
                    Mark Attendance
                  </button>
                ) : !status ? (
                  <div className="h-11 flex items-center justify-center text-sm text-dk-subtle">
                    Waiting for professor to start session
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
