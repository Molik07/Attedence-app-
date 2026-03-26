import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isProfessor = user?.role === 'professor';
  const isStudent = user?.role === 'student';

  const navItems = isProfessor
    ? [{ path: '/professor', label: 'Dashboard' }]
    : [
        { path: '/student', label: 'Today' },
        { path: '/student/scan', label: 'Scan' },
        { path: '/student/stats', label: 'Stats' },
      ];

  return (
    <div className="min-h-screen bg-dk-bg flex flex-col">
      {/* Top bar */}
      <header className="bg-dk-bg/80 backdrop-blur-lg border-b border-dk-border sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-base font-semibold text-dk-text tracking-tight">
            Attendance
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-dk-text-secondary hidden sm:inline">
              {user?.name}
            </span>
            <button
              onClick={handleLogout}
              className="text-sm text-apple-blue hover:opacity-80 transition-opacity duration-150"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 pb-24">
        {children}
      </main>

      {/* Bottom tab bar */}
      <nav className="bg-dk-bg/80 backdrop-blur-lg border-t border-dk-border fixed bottom-0 left-0 right-0 z-50">
        <div className="max-w-2xl mx-auto px-4 flex items-center justify-around h-14">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-center h-11 px-5 rounded-apple text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-apple-blue'
                    : 'text-dk-subtle hover:text-dk-text-secondary'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
