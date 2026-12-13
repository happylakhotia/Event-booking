import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/seedData';
import { CATEGORY_ICONS, formatShortDate } from '../utils/eventUtils';

const INTEREST_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');

function getInitials(name) {
  return (name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function ProfilePage() {
  const { currentUser, events, bookings, updateProfile, updatePassword } = useApp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [favoriteCategories, setFavoriteCategories] = useState([]);
  const [profileError, setProfileError] = useState({ field: '', message: '' });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState({ field: '', message: '' });

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.name || '');
    setPhone(currentUser.phone || '');
    setLocation(currentUser.location || '');
    setBio(currentUser.bio || '');
    setFavoriteCategories(currentUser.favoriteCategories || []);
    setProfileError({ field: '', message: '' });
  }, [currentUser]);

  const stats = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') {
      const openSeats = events.reduce((sum, ev) => sum + (ev.availableSeats || 0), 0);
      return [
        { label: 'Events listed', value: events.length },
        { label: 'Open seats', value: openSeats.toLocaleString('en-IN') },
      ];
    }
    const myConfirmed = bookings.filter(
      (b) => b.userId === currentUser.id && b.status === 'confirmed'
    );
    const totalTickets = myConfirmed.reduce((sum, b) => sum + (b.quantity || 0), 0);
    return [
      { label: 'Confirmed bookings', value: myConfirmed.length },
      { label: 'Active tickets', value: totalTickets },
    ];
  }, [currentUser, events, bookings]);

  const toggleCategory = (category) => {
    setFavoriteCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const res = updateProfile({
      name,
      phone,
      location,
      bio,
      favoriteCategories,
    });
    if (!res.ok) {
      setProfileError({ field: res.field || '', message: res.error || '' });
      return;
    }
    setProfileError({ field: '', message: '' });
  };

  const handleResetForm = () => {
    if (!currentUser) return;
    setName(currentUser.name || '');
    setPhone(currentUser.phone || '');
    setLocation(currentUser.location || '');
    setBio(currentUser.bio || '');
    setFavoriteCategories(currentUser.favoriteCategories || []);
    setProfileError({ field: '', message: '' });
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setPwError({ field: 'currentPassword', message: 'Enter your current password.' });
      return;
    }
    if (newPassword.length < 8) {
      setPwError({
        field: 'newPassword',
        message: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError({
        field: 'confirmPassword',
        message: 'New passwords do not match.',
      });
      return;
    }

    const res = updatePassword({ currentPassword, newPassword });
    if (!res.ok) {
      setPwError({ field: res.field || '', message: res.error || '' });
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwError({ field: '', message: '' });
  };

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="min-h-screen relative overflow-x-hidden pb-24 md:pb-16">
      {/* Ambient Stage Spotlight Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-coral/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-violet-glow/15 blur-3xl" />
      </div>

      <Navbar />

      <main className="relative z-10 mx-auto max-w-6xl px-4 md:px-6 pt-6 md:pt-10 flex flex-col gap-6">
        {!currentUser ? (
          <section className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/10 p-10 md:p-16 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-dark-surface-container border border-white/15 flex items-center justify-center text-coral">
              <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                person
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-text-primary">
              Sign in to manage your profile
            </h1>
            <p className="text-text-muted max-w-md text-body-md">
              Update your name, contact phone number, city, and event preferences.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              <Link
                to="/login"
                className="px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-6 py-3 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg"
              >
                Create account
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* Profile Hero Summary Card */}
            <section
              aria-label="Profile overview"
              className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/15 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl"
            >
              <div className="flex items-start sm:items-center gap-4 sm:gap-5">
                <div
                  aria-hidden="true"
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center font-headline text-headline-md sm:text-headline-lg shrink-0 ${
                    isAdmin
                      ? 'bg-gradient-to-br from-violet-glow to-magenta text-text-primary'
                      : 'bg-gradient-to-br from-coral to-magenta text-midnight'
                  }`}
                >
                  {getInitials(currentUser.name)}
                </div>

                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text-primary truncate">
                      {currentUser.name}
                    </h1>
                    <span
                      className={`px-3 py-0.5 rounded-full font-label text-label-sm border ${
                        isAdmin
                          ? 'bg-violet-glow/25 text-text-primary border-violet-glow/40'
                          : 'bg-coral/15 text-coral border-coral/35'
                      }`}
                    >
                      {isAdmin ? 'Admin' : 'Attendee'}
                    </span>
                  </div>

                  <p className="text-text-muted text-body-md truncate">
                    {currentUser.email}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-text-muted text-body-sm pt-0.5">
                    {currentUser.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="material-symbols-outlined text-base text-coral"
                          aria-hidden="true"
                        >
                          location_on
                        </span>
                        <span>{currentUser.location}</span>
                      </span>
                    )}
                    {currentUser.phone && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <span
                          className="material-symbols-outlined text-base text-coral"
                          aria-hidden="true"
                        >
                          call
                        </span>
                        <span>{currentUser.phone}</span>
                      </span>
                    )}
                    {currentUser.joinedAt && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <span
                          className="material-symbols-outlined text-base text-coral"
                          aria-hidden="true"
                        >
                          calendar_today
                        </span>
                        <span>Member since {formatShortDate(currentUser.joinedAt)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0">
                {stats.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg bg-dark-surface-container/90 border border-white/10 px-4 py-3 text-center"
                  >
                    <span className="block font-headline text-headline-md text-text-primary tabular-nums">
                      {item.value}
                    </span>
                    <span className="text-text-muted text-body-sm">{item.label}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 2-Column Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Personal Details Form */}
              <section
                aria-label="Personal details"
                className="lg:col-span-8 rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/15 p-6 md:p-8 flex flex-col gap-6"
              >
                <div>
                  <h2 className="font-headline text-headline-md text-text-primary">
                    Personal details
                  </h2>
                  <p className="text-text-muted text-body-md mt-1">
                    Keep your contact information and event preferences up to date.
                  </p>
                </div>

                <form onSubmit={handleSaveProfile} className="flex flex-col gap-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-text-primary font-label text-label-md">
                        Full name
                      </span>
                      <div className="relative flex items-center">
                        <span
                          className="material-symbols-outlined absolute left-3.5 text-text-muted text-lg"
                          aria-hidden="true"
                        >
                          person
                        </span>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            setProfileError({ field: '', message: '' });
                          }}
                          placeholder="Enter your full name"
                          className={`w-full pl-10 pr-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                            profileError.field === 'name'
                              ? 'border-danger focus:border-danger focus:ring-danger'
                              : 'border-white/15 focus:border-coral focus:ring-coral'
                          }`}
                        />
                      </div>
                      {profileError.field === 'name' && (
                        <span role="alert" className="text-danger text-body-sm">
                          {profileError.message}
                        </span>
                      )}
                    </label>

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
                          value={currentUser.email}
                          disabled
                          className="w-full pl-10 pr-4 py-2.5 rounded bg-dark-surface-container/50 border border-white/10 text-text-muted cursor-not-allowed"
                        />
                      </div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-text-primary font-label text-label-md">
                        Phone number
                      </span>
                      <div className="relative flex items-center">
                        <span
                          className="material-symbols-outlined absolute left-3.5 text-text-muted text-lg"
                          aria-hidden="true"
                        >
                          call
                        </span>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            setProfileError({ field: '', message: '' });
                          }}
                          placeholder="+91 98765 43210"
                          className={`w-full pl-10 pr-4 py-2.5 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                            profileError.field === 'phone'
                              ? 'border-danger focus:border-danger focus:ring-danger'
                              : 'border-white/15 focus:border-coral focus:ring-coral'
                          }`}
                        />
                      </div>
                      {profileError.field === 'phone' && (
                        <span role="alert" className="text-danger text-body-sm">
                          {profileError.message}
                        </span>
                      )}
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-text-primary font-label text-label-md">
                        Location / City
                      </span>
                      <div className="relative flex items-center">
                        <span
                          className="material-symbols-outlined absolute left-3.5 text-text-muted text-lg"
                          aria-hidden="true"
                        >
                          location_on
                        </span>
                        <input
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="e.g., Mumbai, Maharashtra"
                          className="w-full pl-10 pr-4 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary placeholder:text-text-muted focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
                        />
                      </div>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-text-primary font-label text-label-md">
                      Bio
                    </span>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder={
                        isAdmin
                          ? 'Describe your organizer or venue role…'
                          : 'Share the concerts, sports, or theatre nights you love…'
                      }
                      className="w-full px-4 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary placeholder:text-text-muted focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none resize-none"
                    />
                  </label>

                  <div className="flex flex-col gap-2.5">
                    <span className="text-text-primary font-label text-label-md">
                      Preferred event categories
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {INTEREST_CATEGORIES.map((category) => {
                        const selected = favoriteCategories.includes(category);
                        const icon = CATEGORY_ICONS[category] || 'auto_awesome';
                        return (
                          <button
                            key={category}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleCategory(category)}
                            className={
                              selected
                                ? 'inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md shadow-md shadow-coral/20'
                                : 'inline-flex items-center gap-2 px-4 py-2 rounded-full bg-dark-surface-container/80 border border-white/10 text-text-muted hover:text-text-primary hover:border-white/25 transition-colors duration-state-change font-label text-label-md'
                            }
                          >
                            <span className="material-symbols-outlined text-base" aria-hidden="true">
                              {icon}
                            </span>
                            <span>{category}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="px-5 py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg hover:bg-dark-surface-container-high transition-colors"
                    >
                      Reset
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg shadow-lg shadow-coral/20 hover:brightness-110 active:scale-95 transition-transform duration-state-change"
                    >
                      Save changes
                    </button>
                  </div>
                </form>
              </section>

              {/* Right Column: Password & Quick Shortcuts */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                <section
                  aria-label="Account security"
                  className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/15 p-6 flex flex-col gap-4"
                >
                  <div>
                    <h2 className="font-headline text-headline-sm text-text-primary">
                      Security
                    </h2>
                    <p className="text-text-muted text-body-sm mt-1">
                      Update your account password.
                    </p>
                  </div>

                  <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-3.5" noValidate>
                    <label className="flex flex-col gap-1">
                      <span className="text-text-primary font-label text-label-md">
                        Current password
                      </span>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => {
                          setCurrentPassword(e.target.value);
                          setPwError({ field: '', message: '' });
                        }}
                        placeholder="Enter current password"
                        className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                          pwError.field === 'currentPassword'
                            ? 'border-danger focus:border-danger focus:ring-danger'
                            : 'border-white/15 focus:border-coral focus:ring-coral'
                        }`}
                      />
                      {pwError.field === 'currentPassword' && (
                        <span role="alert" className="text-danger text-body-sm">
                          {pwError.message}
                        </span>
                      )}
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-text-primary font-label text-label-md">
                        New password
                      </span>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setPwError({ field: '', message: '' });
                        }}
                        placeholder="Minimum 8 characters"
                        className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                          pwError.field === 'newPassword'
                            ? 'border-danger focus:border-danger focus:ring-danger'
                            : 'border-white/15 focus:border-coral focus:ring-coral'
                        }`}
                      />
                      {pwError.field === 'newPassword' && (
                        <span role="alert" className="text-danger text-body-sm">
                          {pwError.message}
                        </span>
                      )}
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-text-primary font-label text-label-md">
                        Confirm new password
                      </span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setPwError({ field: '', message: '' });
                        }}
                        placeholder="Re-enter new password"
                        className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
                          pwError.field === 'confirmPassword'
                            ? 'border-danger focus:border-danger focus:ring-danger'
                            : 'border-white/15 focus:border-coral focus:ring-coral'
                        }`}
                      />
                      {pwError.field === 'confirmPassword' && (
                        <span role="alert" className="text-danger text-body-sm">
                          {pwError.message}
                        </span>
                      )}
                    </label>

                    <button
                      type="submit"
                      className="mt-1 w-full py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-md hover:bg-dark-surface-container-high hover:border-white/25 transition-colors"
                    >
                      Update password
                    </button>
                  </form>
                </section>

                <section
                  aria-label="Quick navigation"
                  className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/15 p-6 flex flex-col gap-3"
                >
                  <h2 className="font-headline text-headline-sm text-text-primary">
                    Quick links
                  </h2>
                  <Link
                    to="/"
                    className="flex items-center justify-between px-4 py-3 rounded-lg bg-dark-surface-container/90 border border-white/10 text-text-primary hover:border-coral/40 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 font-label text-label-md">
                      <span className="material-symbols-outlined text-lg text-coral" aria-hidden="true">
                        explore
                      </span>
                      Browse upcoming events
                    </span>
                    <span className="material-symbols-outlined text-base text-text-muted" aria-hidden="true">
                      chevron_right
                    </span>
                  </Link>

                  {isAdmin ? (
                    <Link
                      to="/admin"
                      className="flex items-center justify-between px-4 py-3 rounded-lg bg-dark-surface-container/90 border border-white/10 text-text-primary hover:border-violet-glow/50 transition-colors"
                    >
                      <span className="flex items-center gap-2.5 font-label text-label-md">
                        <span className="material-symbols-outlined text-lg text-violet-glow" aria-hidden="true">
                          admin_panel_settings
                        </span>
                        Open Admin Console
                      </span>
                      <span className="material-symbols-outlined text-base text-text-muted" aria-hidden="true">
                        chevron_right
                      </span>
                    </Link>
                  ) : (
                    <Link
                      to="/bookings"
                      className="flex items-center justify-between px-4 py-3 rounded-lg bg-dark-surface-container/90 border border-white/10 text-text-primary hover:border-coral/40 transition-colors"
                    >
                      <span className="flex items-center gap-2.5 font-label text-label-md">
                        <span className="material-symbols-outlined text-lg text-coral" aria-hidden="true">
                          confirmation_number
                        </span>
                        View My Bookings
                      </span>
                      <span className="material-symbols-outlined text-base text-text-muted" aria-hidden="true">
                        chevron_right
                      </span>
                    </Link>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

