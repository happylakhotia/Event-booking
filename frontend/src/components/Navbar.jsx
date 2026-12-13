import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function Navbar({ onOpenMobileFilters }) {
  const { currentUser, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    isActive
      ? 'px-4 py-2 rounded-full bg-white/10 text-text-primary font-label text-label-lg transition-colors duration-state-change'
      : 'px-4 py-2 rounded-full text-text-muted hover:text-text-primary hover:bg-white/5 transition-colors duration-state-change font-label text-label-lg';

  const mobileNavClass = ({ isActive }) =>
    `flex flex-col items-center gap-0.5 transition-colors duration-state-change ${
      isActive ? 'text-coral' : 'text-text-muted hover:text-text-primary'
    }`;

  return (
    <>
      {/* Desktop & Tablet Floating Glass Navigation */}
      <header className="hidden md:block sticky top-4 z-40 mx-auto max-w-7xl px-6">
        <nav
          aria-label="Primary navigation"
          className="bg-dark-surface/75 backdrop-blur-xl border border-white/10 rounded-full px-6 py-3 flex items-center justify-between gap-4 lg:gap-6 shadow-xl shadow-black/25"
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral rounded-full shrink-0"
          >
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-coral to-magenta flex items-center justify-center text-midnight">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                confirmation_number
              </span>
            </span>
            <span className="font-headline text-headline-sm text-text-primary tracking-tight">
              Showtime
            </span>
          </Link>

          <div className="flex items-center gap-1.5 lg:gap-2">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            {currentUser?.role !== 'admin' && (
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {currentUser?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 ${navLinkClass({ isActive })}`
                }
              >
                <span>Admin</span>
                <span className="px-2 py-0.5 rounded-full bg-violet-glow/25 text-text-primary border border-violet-glow/40 text-label-sm">
                  Admin
                </span>
              </NavLink>
            )}
            {currentUser && (
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
            )}
          </div>

          <div className="flex items-center gap-3 lg:gap-4 shrink-0">
            {currentUser ? (
              <>
                <Link
                  to="/profile"
                  className="text-text-primary hover:text-coral font-label text-label-md hidden lg:inline transition-colors"
                >
                  {currentUser.name}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-dark-surface-container border border-white/10 text-text-muted hover:text-text-primary hover:border-white/25 transition-colors duration-state-change font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    logout
                  </span>
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full bg-dark-surface-container border border-white/15 text-text-primary hover:bg-dark-surface-container-high transition-colors duration-state-change font-label text-label-md"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md hover:brightness-110 transition-transform duration-state-change"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* Mobile Compact Top Glass Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-dark-surface/80 backdrop-blur-xl border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-coral to-magenta flex items-center justify-center text-midnight">
            <span className="material-symbols-outlined text-lg" aria-hidden="true">
              confirmation_number
            </span>
          </span>
          <span className="font-headline text-headline-sm text-text-primary">
            Showtime
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          {onOpenMobileFilters && (
            <button
              type="button"
              onClick={onOpenMobileFilters}
              aria-label="Open filters"
              className="w-9 h-9 rounded-full bg-dark-surface-container border border-white/15 flex items-center justify-center text-text-primary"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                tune
              </span>
            </button>
          )}
          {currentUser ? (
            <button
              type="button"
              onClick={handleLogout}
              title={`Signed in as ${currentUser.name} — tap to log out`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dark-surface-container border border-white/10 text-text-muted hover:text-text-primary font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            >
              <span className="text-text-primary max-w-[100px] truncate">{currentUser.name}</span>
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                logout
              </span>
            </button>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-dark-surface/90 backdrop-blur-xl border-t border-white/10 px-4 py-2.5 flex items-center justify-around"
      >
        <NavLink to="/" end className={mobileNavClass}>
          <span className="material-symbols-outlined text-xl" aria-hidden="true">
            explore
          </span>
          <span className="text-label-sm font-label">Events</span>
        </NavLink>

        {currentUser?.role !== 'admin' && (
          <NavLink to="/bookings" className={mobileNavClass}>
            <span className="material-symbols-outlined text-xl" aria-hidden="true">
              confirmation_number
            </span>
            <span className="text-label-sm font-label">Bookings</span>
          </NavLink>
        )}

        {currentUser?.role === 'admin' && (
          <NavLink to="/admin" className={mobileNavClass}>
            <span className="material-symbols-outlined text-xl" aria-hidden="true">
              admin_panel_settings
            </span>
            <span className="text-label-sm font-label">Admin</span>
          </NavLink>
        )}

        <NavLink to={currentUser ? '/profile' : '/login'} className={mobileNavClass}>
          <span className="material-symbols-outlined text-xl" aria-hidden="true">
            person
          </span>
          <span className="text-label-sm font-label">
            {currentUser ? 'Profile' : 'Sign in'}
          </span>
        </NavLink>
      </nav>
    </>
  );
}

