import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';

function renderAt(path = '/') {
  window.history.pushState({}, '', path);
  return render(<App />);
}

describe('Showtime Event Booking Frontend', () => {
  it('renders upcoming events, disables Sold out and Started buttons, and filters by search/category', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByText('Upcoming events')).toBeInTheDocument();
    expect(screen.getByText('Showing 6 events')).toBeInTheDocument();

    const soldOutBtn = screen.getByRole('button', { name: 'Sold out' });
    expect(soldOutBtn).toBeDisabled();

    const startedBtn = screen.getByRole('button', { name: 'Started' });
    expect(startedBtn).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /Concert/i }));
    expect(screen.getByText('Showing 2 events')).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText('Artist, match, or play');
    await user.type(nameInput, 'Rahman');
    expect(screen.getByText('Showing 1 event')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText('Showing 6 events')).toBeInTheDocument();
  });

  it('validates ticket quantity in booking modal and confirms a valid booking', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const techHeading = screen.getByRole('heading', { name: 'TechSparks India 2027' });
    const techCard = techHeading.closest('article');
    await user.click(within(techCard).getByRole('button', { name: 'Book' }));

    const dialog = screen.getByRole('dialog');
    const qtyInput = within(dialog).getByLabelText('Select tickets');
    await user.clear(qtyInput);
    await user.type(qtyInput, '8');

    expect(
      within(dialog).getByText('Only 6 seats available for this event.')
    ).toBeInTheDocument();

    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(within(dialog).getByRole('button', { name: /Confirm booking/i }));

    expect(within(dialog).getByText('Booking confirmed')).toBeInTheDocument();
  });

  it('switches demo pills cleanly on login, uses @gmail.com for attendee, and hides My Bookings for admin', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    const adminDemoBtn = screen.getByRole('button', { name: 'Admin (Meera)' });
    const attendeeDemoBtn = screen.getByRole('button', { name: 'Attendee (Aarav)' });

    expect(adminDemoBtn).toHaveAttribute('aria-pressed', 'true');
    expect(attendeeDemoBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(attendeeDemoBtn);
    expect(attendeeDemoBtn).toHaveAttribute('aria-pressed', 'true');
    expect(adminDemoBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByPlaceholderText('you@example.com')).toHaveValue(
      'aarav.mehta@gmail.com'
    );

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('My Bookings')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Log out/i }));
    await user.click(screen.getByRole('button', { name: 'Admin (Meera)' }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await screen.findByText('Upcoming events');
    expect(screen.queryByText('My Bookings')).not.toBeInTheDocument();
    expect(screen.getAllByText('Admin').length).toBeGreaterThan(0);
  });

  it('allows attendee to cancel a confirmed booking in My Bookings', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.click(screen.getByRole('button', { name: 'Attendee (Aarav)' }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await user.click(await screen.findByRole('link', { name: 'My Bookings' }));

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel booking' });
    const initialCount = cancelButtons.length;
    expect(initialCount).toBeGreaterThan(0);

    await user.click(cancelButtons[0]);
    const alertDialog = screen.getByRole('alertdialog');
    await user.click(
      within(alertDialog).getByRole('button', { name: 'Confirm cancellation' })
    );

    expect(
      screen.getAllByRole('button', { name: 'Cancel booking' })
    ).toHaveLength(initialCount - 1);
  });

  it('allows admin to publish an event, add seats, and delete an event', async () => {
    const user = userEvent.setup();
    renderAt('/admin');

    const panel = screen.getByLabelText('Add event panel');
    await user.type(within(panel).getByPlaceholderText('e.g., EVT-DEL-07'), 'EVT-TEST-01');
    await user.type(
      within(panel).getByPlaceholderText('e.g., Zomaland Delhi 2027'),
      'Test Fest 2027'
    );
    await user.type(
      within(panel).getByPlaceholderText('e.g., JLN Stadium, New Delhi'),
      'Delhi Grounds'
    );
    await user.click(within(panel).getByRole('button', { name: 'Publish event' }));

    expect(screen.getAllByText('Test Fest 2027').length).toBeGreaterThan(0);

    const row = screen.getAllByText('Test Fest 2027')[0].closest('tr');
    await user.click(within(row).getByRole('button', { name: 'Add seats' }));
    const seatsDialog = screen.getByRole('dialog', { name: 'Add seats' });
    await user.click(within(seatsDialog).getByRole('button', { name: 'Save seats' }));

    expect(within(row).getByText('450 / 450')).toBeInTheDocument();

    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    const delDialog = screen.getByRole('alertdialog');
    await user.click(within(delDialog).getByRole('button', { name: 'Delete event' }));

    expect(screen.queryByText('Test Fest 2027')).not.toBeInTheDocument();
  });

  it('allows updating name, phone, and location on the Profile page', async () => {
    const user = userEvent.setup();
    renderAt('/profile');

    const nameInput = screen.getByPlaceholderText('Enter your full name');
    const phoneInput = screen.getByPlaceholderText('+91 98765 43210');
    const locationInput = screen.getByPlaceholderText('e.g., Mumbai, Maharashtra');

    await user.clear(nameInput);
    await user.type(nameInput, 'Meera Sharma');
    await user.clear(phoneInput);
    await user.type(phoneInput, '+91 99999 88888');
    await user.clear(locationInput);
    await user.type(locationInput, 'Pune, Maharashtra');

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByRole('heading', { name: 'Meera Sharma' })).toBeInTheDocument();
    expect(screen.getByText('Pune, Maharashtra')).toBeInTheDocument();
    expect(screen.getByText('+91 99999 88888')).toBeInTheDocument();
  });
});
