import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import Layout from '../../components/Layout';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ProfessorDashboard() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gpsLoading, setGpsLoading] = useState(null); // timetableId being loaded
  const navigate = useNavigate();

  const today = new Date();
  const dayName = DAYS[today.getDay()];
  const dateStr = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await api.getProfessorClasses();
      setClasses(data);
    } catch (err) {
      setError('Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const startAttendance = async (timetableId) => {
    setGpsLoading(timetableId);
    setError('');

    try {
      // Get GPS coordinates
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude } = position.coords;

      const data = await api.generateQR(timetableId, latitude, longitude);
      navigate('/professor/qr', { state: data });
    } catch (err) {
      if (err.code === 1) {
        setError('Location access denied. Please enable GPS to start attendance.');
      } else if (err.code === 2) {
        setError('Unable to determine your location. Please try again.');
      } else if (err.error) {
        setError(err.error);
      } else {
        setError('Failed to start attendance session.');
      }
    } finally {
      setGpsLoading(null);
    }
  };

  const viewAttendance = (sessionId) => {
    navigate(`/professor/attendance/${sessionId}`);
  };

  return (
    <Layout>
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-dk-text tracking-tight">
          {dayName}
        </h2>
        <p className="text-sm text-dk-muted mt-0.5">{dateStr}</p>
      </div>

      {error && (
        <div className="bg-red-500/10 text-red-400 text-sm px-4 py-3 rounded-apple border border-red-500/20 mb-4">
          {error}
        </div>
      )}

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
          {classes.map((cls) => (
            <div
              key={cls.timetable_id}
              className="bg-dk-card rounded-apple-lg border border-dk-border p-5 transition-all duration-150"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold text-dk-text truncate">
                    {cls.subject_name}
                  </h3>
                  <p className="text-sm text-dk-muted mt-0.5">
                    {cls.subject_code}
                  </p>
                </div>
                <span className="text-xs font-medium text-dk-muted bg-dk-elevated px-2.5 py-1 rounded-full ml-3 shrink-0">
                  {cls.student_count} students
                </span>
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

              {cls.active_session_id ? (
                <button
                  onClick={() => viewAttendance(cls.active_session_id)}
                  className="w-full h-11 bg-green-500/10 text-green-400 text-sm font-medium rounded-apple border border-green-500/20 hover:bg-green-500/20 transition-colors duration-150"
                >
                  View Attendance Sheet
                </button>
              ) : (
                <button
                  onClick={() => startAttendance(cls.timetable_id)}
                  disabled={gpsLoading === cls.timetable_id}
                  className="w-full h-11 bg-apple-blue text-white text-sm font-medium rounded-apple hover:bg-blue-600 active:bg-blue-700 disabled:opacity-50 transition-colors duration-150"
                >
                  {gpsLoading === cls.timetable_id ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Getting location...
                    </span>
                  ) : (
                    'Start Attendance'
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
