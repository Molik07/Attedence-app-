import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api';

export default function QRDisplay() {
  const location = useLocation();
  const navigate = useNavigate();
  const data = location.state;

  const [timeLeft, setTimeLeft] = useState(0);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!data) {
      navigate('/professor');
      return;
    }

    const expiresAt = new Date(data.expiresAt).getTime();

    const tick = () => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        setExpired(true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [data, navigate]);

  const handleClose = useCallback(async () => {
    if (data?.sessionId) {
      try {
        await api.closeSession(data.sessionId);
      } catch (err) {
        // Session may already be closed
      }
    }
    navigate(`/professor/attendance/${data.sessionId}`);
  }, [data, navigate]);

  const handleViewSheet = () => {
    navigate(`/professor/attendance/${data.sessionId}`);
  };

  if (!data) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = data ? timeLeft / 900 : 0; // 900 seconds = 15 minutes

  return (
    <div className="min-h-screen bg-dk-bg flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm text-center">
        {/* Subject name */}
        <h2 className="text-xl font-semibold text-white tracking-tight mb-1">
          {data.subjectName}
        </h2>
        <p className="text-sm text-dk-muted mb-8">
          Scan to mark attendance
        </p>

        {/* QR Code */}
        <div className="relative inline-block mb-8">
          <div className={`bg-white p-4 rounded-2xl transition-opacity duration-150 ${expired ? 'opacity-30' : ''}`}>
            <img
              src={data.qrDataUrl}
              alt="QR Code"
              className="w-64 h-64 sm:w-72 sm:h-72"
            />
          </div>
          {expired && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-dk-card/90 backdrop-blur-sm rounded-apple-lg px-6 py-4 border border-dk-border">
                <p className="text-base font-semibold text-white">Expired</p>
              </div>
            </div>
          )}
        </div>

        {/* Timer */}
        <div className="mb-8">
          {/* Progress bar */}
          <div className="w-full h-1 bg-dk-border rounded-full overflow-hidden mb-3">
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                timeLeft <= 60 ? 'bg-red-500' : timeLeft <= 120 ? 'bg-yellow-500' : 'bg-apple-blue'
              }`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          <div className={`text-3xl font-semibold tabular-nums tracking-tight ${
            expired ? 'text-dk-subtle' : timeLeft <= 60 ? 'text-red-400' : 'text-white'
          }`}>
            {minutes}:{seconds.toString().padStart(2, '0')}
          </div>
          <p className="text-sm text-dk-subtle mt-1">
            {expired ? 'QR code has expired' : 'remaining'}
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          {expired ? (
            <button
              onClick={handleViewSheet}
              className="w-full h-12 bg-apple-blue text-white text-base font-medium rounded-apple hover:bg-blue-600 transition-colors duration-150"
            >
              View Attendance Sheet
            </button>
          ) : (
            <button
              onClick={handleClose}
              className="w-full h-12 bg-dk-elevated text-white text-base font-medium rounded-apple hover:bg-dk-border transition-colors duration-150"
            >
              End Session Early
            </button>
          )}

          <button
            onClick={() => navigate('/professor')}
            className="w-full h-12 text-apple-blue text-base font-medium rounded-apple hover:bg-dk-card transition-colors duration-150"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
