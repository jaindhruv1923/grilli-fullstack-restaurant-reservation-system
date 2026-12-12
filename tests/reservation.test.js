/**
 * @jest-environment jsdom
 */

describe('Reservation Form Handler', () => {
  let formElement;
  let msgElement;

  beforeEach(() => {
    document.body.innerHTML = `
      <form id="reservation-form">
        <input name="name" value="" />
        <input name="phone" value="" />
        <select name="person"><option value="2">2 Person</option></select>
        <input name="reservation-date" value="" />
        <select name="time"><option value="08:00pm">08:00 pm</option></select>
        <textarea name="message"></textarea>
      </form>
      <div id="reservation-msg"></div>
    `;

    formElement = document.getElementById('reservation-form');
    msgElement = document.getElementById('reservation-msg');

    Object.defineProperty(window, 'location', {
      value: { origin: 'http://localhost:3000' },
      writable: true
    });

    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.resetModules();
    jest.restoreAllMocks();
  });

  function loadScript() {
    require('../frontend/assets/js/reservation.js');
  }

  test('shows validation message if required fields are missing', async () => {
    loadScript();

    const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
    formElement.dispatchEvent(submitEvent);

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('submits form payload and displays success message on ok response', async () => {
    formElement.querySelector('[name="name"]').value = 'John Doe';
    formElement.querySelector('[name="phone"]').value = '1234567890';
    formElement.querySelector('[name="reservation-date"]').value = '2026-05-10';

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();

    const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
    formElement.dispatchEvent(submitEvent);
    await new Promise(process.nextTick);

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/reservations',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'John Doe',
          phone: '1234567890',
          guests: '2',
          date: '2026-05-10',
          time: '08:00pm',
          message: ''
        })
      })
    );

    expect(msgElement.textContent).toBe('Table booked successfully! We will contact you shortly.');
  });

  test('handles API error response correctly', async () => {
    formElement.querySelector('[name="name"]').value = 'Jane Doe';
    formElement.querySelector('[name="phone"]').value = '9876543210';
    formElement.querySelector('[name="reservation-date"]').value = '2026-05-12';

    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: 'Fully booked on this date.' })
    });

    loadScript();

    const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
    formElement.dispatchEvent(submitEvent);
    await new Promise(process.nextTick);

    expect(msgElement.textContent).toBe('Fully booked on this date.');
  });

  test('handles network failure', async () => {
    formElement.querySelector('[name="name"]').value = 'Alice';
    formElement.querySelector('[name="phone"]').value = '1112223333';
    formElement.querySelector('[name="reservation-date"]').value = '2026-05-15';

    global.fetch.mockRejectedValueOnce(new Error('Network offline'));

    loadScript();

    const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
    formElement.dispatchEvent(submitEvent);
    await new Promise(process.nextTick);

    expect(msgElement.textContent).toBe('Could not connect to server. Please make sure the backend is running.');
  });
});
