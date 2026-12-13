import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { login, isApiEnabled } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState(() =>
    isApiEnabled ? '' : 'meera.nair@showtime.in'
  );
  const [password, setPassword] = useState(() =>
    isApiEnabled ? '' : 'OpeningNight27'
  );
  const [errors, setErrors] = useState({ email: '', password: '', form: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const nextErrors = { email: '', password: '', form: '' };

    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    if (nextErrors.email || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.ok) {
        setErrors({ ...nextErrors, form: res.error });
        return;
      }
      navigate('/');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword = 'OpeningNight27') => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({ email: '', password: '', form: '' });
  };

  const demoAccounts = isApiEnabled
    ? [{ label: 'Demo Attendee', demoEmail: 'user@example.com', demoPassword: 'TestUserPass123!' }]
    : [
        { label: 'Admin (Meera)', demoEmail: 'meera.nair@showtime.in', demoPassword: 'OpeningNight27' },
        { label: 'Attendee (Aarav)', demoEmail: 'aarav.mehta@gmail.com', demoPassword: 'OpeningNight27' },
      ];

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-midnight text-text-primary">
      {/* Left: Concert Stage Showcase */}
      <section
        aria-label="Showtime brand showcase"
        className="lg:col-span-7 relative min-h-[260px] lg:min-h-screen flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-hidden"
      >
        <img
          src="/images/auth_concert_bg.jpg"
          alt="Performer silhouetted on concert stage under coral and violet spotlights"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/60 to-midnight/30" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-midnight/70 via-transparent to-midnight" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-gradient-to-br from-coral to-magenta flex items-center justify-center text-midnight">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                confirmation_number
              </span>
            </span>
            <span className="font-headline text-headline-md text-text-primary">
              Showtime
            </span>
          </Link>

          <Link
            to="/"
            className="px-4 py-2 rounded-full bg-dark-surface/75 backdrop-blur-md border border-white/15 text-text-primary font-label text-label-md hover:bg-dark-surface"
          >
            Browse events
          </Link>
        </div>

        <div className="relative z-10 max-w-xl flex flex-col gap-3 mt-8 lg:mt-0">
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-text-primary text-balance">
            Every seat has a story. Take yours.
          </h1>
          <p className="text-text-muted max-w-md text-body-md lg:text-body-lg">
            Concerts, conferences, cricket nights, and theatre across India—collect your opening night pass in seconds.
          </p>
        </div>
      </section>

      {/* Right: Frosted Glass Log In Form */}
      <section
        aria-label="Log in form"
        className="lg:col-span-5 relative flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-midnight"
      >
        <div className="pointer-events-none absolute top-1/4 right-1/4 w-72 h-72 rounded-full bg-coral/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-1/4 left-1/4 w-72 h-72 rounded-full bg-violet-glow/15 blur-3xl" />

        <div className="relative z-10 w-full max-w-md rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/15 p-6 sm:p-8 shadow-2xl flex flex-col gap-6">
          <header className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-text-primary">
              Welcome back
            </h2>
            <p className="text-text-muted text-body-md">
              Sign in to access your tickets and upcoming bookings.
            </p>
          </header>

          {/* Quick Demo Switcher */}
          <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-dark-surface-container/80 border border-white/10">
            <span className="text-text-muted text-label-sm font-label px-1.5">
              Demo:
            </span>
            {demoAccounts.map(({ label, demoEmail, demoPassword }) => {
              const active = email.trim().toLowerCase() === demoEmail;
              return (
                <button
                  key={demoEmail}
                  type="button"
                  aria-pressed={active}
                  onClick={() => fillDemo(demoEmail, demoPassword)}
                  className={`px-3 py-1 rounded-full border font-label text-label-sm transition-colors duration-state-change ${
                    active
                      ? 'bg-violet-glow/25 border-violet-glow/60 text-text-primary hover:bg-violet-glow/30'
                      : 'bg-dark-surface border-white/15 text-text-muted hover:text-text-primary hover:border-white/30'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {errors.form && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded bg-danger/15 border border-danger/40 text-text-primary text-body-sm"
              >
                <span className="material-symbols-outlined text-base text-danger" aria-hidden="true">
                  error
                </span>
                <span>{errors.form}</span>
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-text-primary font-label text-label-md">
                Email address
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3.5 text-text-muted text-lg"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, email: '', form: '' }));
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                    errors.email
                      ? 'border-danger focus:border-danger focus:ring-danger'
                      : 'border-white/15 focus:border-coral focus:ring-coral'
                  }`}
                />
              </div>
              {errors.email && (
                <span role="alert" className="text-danger text-body-sm">
                  {errors.email}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-text-primary font-label text-label-md">
                Password
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3.5 text-text-muted text-lg"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, password: '', form: '' }));
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                    errors.password
                      ? 'border-danger focus:border-danger focus:ring-danger'
                      : 'border-white/15 focus:border-coral focus:ring-coral'
                  }`}
                />
              </div>
              {errors.password && (
                <span role="alert" className="text-danger text-body-sm">
                  {errors.password}
                </span>
              )}
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg shadow-lg shadow-coral/25 hover:brightness-110 transition-transform duration-state-change disabled:opacity-60 disabled:cursor-wait"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <footer className="pt-4 border-t border-white/10 flex items-center justify-between">
            <span className="text-text-muted text-body-sm">New to Showtime?</span>
            <Link
              to="/register"
              className="text-coral font-label text-label-md hover:underline"
            >
              Create an account
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}

