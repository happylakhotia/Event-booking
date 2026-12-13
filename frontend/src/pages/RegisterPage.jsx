import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function RegisterPage() {
  const { register, isApiEnabled } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('user');
  const [errors, setErrors] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    form: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const next = {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      form: '',
    };

    if (!name.trim()) next.name = 'Full name is required.';
    if (!email.trim() || !email.includes('@')) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (!confirmPassword || password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }

    if (
      next.name ||
      next.email ||
      next.password ||
      next.confirmPassword
    ) {
      setErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({ name, email, password, role });
      if (!res.ok) {
        setErrors({ ...next, form: res.error });
        return;
      }
      navigate('/');
    } finally {
      setSubmitting(false);
    }
  };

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
            Front-row energy, without the queue.
          </h1>
          <p className="text-text-muted max-w-md text-body-md lg:text-body-lg">
            Join Showtime to book marquee 2027 concerts, conferences, sports, and theatre across India.
          </p>
        </div>
      </section>

      {/* Right: Frosted Glass Register Form */}
      <section
        aria-label="Create account form"
        className="lg:col-span-5 relative flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-midnight"
      >
        <div className="pointer-events-none absolute top-1/4 right-1/4 w-72 h-72 rounded-full bg-coral/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-1/4 left-1/4 w-72 h-72 rounded-full bg-violet-glow/15 blur-3xl" />

        <div className="relative z-10 w-full max-w-md rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/15 p-6 sm:p-8 shadow-2xl flex flex-col gap-6">
          <header className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-text-primary">
              Create account
            </h2>
            <p className="text-text-muted text-body-md">
              Set up your Showtime pass in under a minute.
            </p>
          </header>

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
                Full name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((p) => ({ ...p, name: '', form: '' }));
                }}
                placeholder="Enter your full name"
                className={`w-full px-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                  errors.name
                    ? 'border-danger focus:border-danger focus:ring-danger'
                    : 'border-white/15 focus:border-coral focus:ring-coral'
                }`}
              />
              {errors.name && (
                <span role="alert" className="text-danger text-body-sm">
                  {errors.name}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-text-primary font-label text-label-md">
                Email address
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((p) => ({ ...p, email: '', form: '' }));
                }}
                placeholder="you@example.com"
                className={`w-full px-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                  errors.email
                    ? 'border-danger focus:border-danger focus:ring-danger'
                    : 'border-white/15 focus:border-coral focus:ring-coral'
                }`}
              />
              {errors.email && (
                <span role="alert" className="text-danger text-body-sm">
                  {errors.email}
                </span>
              )}
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="text-text-primary font-label text-label-md">
                  Password
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((p) => ({ ...p, password: '', form: '' }));
                  }}
                  placeholder="Min 8 chars"
                  className={`w-full px-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                    errors.password
                      ? 'border-danger focus:border-danger focus:ring-danger'
                      : 'border-white/15 focus:border-coral focus:ring-coral'
                  }`}
                />
                {errors.password && (
                  <span role="alert" className="text-danger text-body-sm">
                    {errors.password}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-text-primary font-label text-label-md">
                  Confirm password
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrors((p) => ({ ...p, confirmPassword: '', form: '' }));
                  }}
                  placeholder="Re-enter password"
                  className={`w-full px-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                    errors.confirmPassword
                      ? 'border-danger focus:border-danger focus:ring-danger'
                      : 'border-white/15 focus:border-coral focus:ring-coral'
                  }`}
                />
                {errors.confirmPassword && (
                  <span role="alert" className="text-danger text-body-sm">
                    {errors.confirmPassword}
                  </span>
                )}
              </label>
            </div>

            {!isApiEnabled && (
              <label className="flex flex-col gap-1.5">
                <span className="text-text-primary font-label text-label-md">
                  Account role
                </span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-4 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
                >
                  <option value="user">Attendee (Book &amp; manage tickets)</option>
                  <option value="admin">Admin (Manage events &amp; seats)</option>
                </select>
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg shadow-lg shadow-coral/25 hover:brightness-110 transition-transform duration-state-change disabled:opacity-60 disabled:cursor-wait"
            >
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <footer className="pt-4 border-t border-white/10 flex items-center justify-between">
            <span className="text-text-muted text-body-sm">
              Already have an account?
            </span>
            <Link
              to="/login"
              className="text-coral font-label text-label-md hover:underline"
            >
              Sign in
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}

