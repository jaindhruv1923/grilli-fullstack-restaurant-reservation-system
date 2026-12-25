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

  /**
   * Loads the reservation script under test.
   * @returns {void}
   */
  function loadScript() {
    require('../frontend/assets/js/reservation.js');
  }

  /**
   * Dispatches a submit event on the form element.
   * @returns {void}
   */
  function submitForm() {
    formElement.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  /**
   * Populates required form inputs for testing.
   * @param {string} name
   * @param {string} phone
   * @param {string} date
   * @returns {void}
   */
  function fillForm(name, phone, date) {
    formElement.querySelector('[name="name"]').value = name;
    formElement.querySelector('[name="phone"]').value = phone;
    formElement.querySelector('[name="reservation-date"]').value = date;
  }

  /**
   * Flushes pending microtasks in the event loop.
   * @returns {Promise<void>}
   */
  function flushPromises() {
    return new Promise(process.nextTick);
  }

  test('shows validation message if required fields are missing', () => {
    loadScript();

    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('submits form payload and displays success message on ok response', async () => {
    fillForm('John Doe', '1234567890', '2026-05-10');

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();

    submitForm();
    await flushPromises();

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
    fillForm('Jane Doe', '9876543210', '2026-05-12');

    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: 'Fully booked on this date.' })
    });

    loadScript();

    submitForm();
    await flushPromises();

    expect(msgElement.textContent).toBe('Fully booked on this date.');
  });

  test('handles network failure', async () => {
    fillForm('Alice', '1112223333', '2026-05-15');

    global.fetch.mockRejectedValueOnce(new Error('Network offline'));

    loadScript();

    submitForm();
    await flushPromises();

    expect(msgElement.textContent).toBe('Could not connect to server. Please make sure the backend is running.');
  });

  test('displays default error message when API error response lacks message property', async () => {
    fillForm('Bob', '5555555555', '2026-06-01');

    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({})
    });

    loadScript();

    submitForm();
    await flushPromises();

    expect(msgElement.textContent).toBe('Something went wrong. Please try again.');
  });

  test('handles invalid JSON in error response gracefully', async () => {
    fillForm('Charlie', '4444444444', '2026-06-02');

    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => {
        throw new Error('Invalid JSON');
      }
    });

    loadScript();

    submitForm();
    await flushPromises();

    expect(msgElement.textContent).toBe('Something went wrong. Please try again.');
  });

  test('resets the form after successful reservation submission', async () => {
    fillForm('David', '3333333333', '2026-06-03');
    const resetSpy = jest.spyOn(formElement, 'reset');

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();

    submitForm();
    await flushPromises();

    expect(resetSpy).toHaveBeenCalled();
  });

  test('fails validation if only phone is missing', () => {
    fillForm('John Doe', '', '2026-05-10');
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('fails validation if only date is missing', () => {
    fillForm('John Doe', '1234567890', '');
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('does nothing safely when reservation form is missing from DOM', () => {
    document.body.innerHTML = '<div id="reservation-msg"></div>';
    expect(() => loadScript()).not.toThrow();
  });

  test('shows booking progress message before network call resolves', async () => {
    fillForm('Eve', '2223334444', '2026-07-01');
    let resolveNetworkCall;
    const fetchPromise = new Promise((resolve) => {
      resolveNetworkCall = resolve;
    });
    global.fetch.mockReturnValueOnce(fetchPromise);

    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Booking your table...');

    resolveNetworkCall({
      ok: true,
      json: async () => ({ message: 'Success' })
    });
    await flushPromises();

    expect(msgElement.textContent).toBe('Table booked successfully! We will contact you shortly.');
  });

  test('fails validation if name is only whitespace', () => {
    fillForm('   ', '1234567890', '2026-05-10');
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('handles invalid JSON in successful response gracefully', async () => {
    fillForm('Frank', '7778889999', '2026-08-01');

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => {
        throw new Error('Invalid JSON');
      }
    });

    loadScript();
    submitForm();
    await flushPromises();

    expect(msgElement.textContent).toBe('Table booked successfully! We will contact you shortly.');
  });

  test('captures optional textarea message value correctly in payload', async () => {
    fillForm('Grace', '9998887777', '2026-08-05');
    formElement.querySelector('[name="message"]').value = 'Window seat please';

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();
    submitForm();
    await flushPromises();

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/reservations',
      expect.objectContaining({
        body: JSON.stringify({
          name: 'Grace',
          phone: '9998887777',
          guests: '2',
          date: '2026-08-05',
          time: '08:00pm',
          message: 'Window seat please'
        })
      })
    );
  });

  test('fails validation if phone is only whitespace', () => {
    fillForm('John Doe', '   ', '2026-05-10');
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('fails validation if date is only whitespace', () => {
    fillForm('John Doe', '1234567890', '   ');
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('passes correct guests selection in payload', async () => {
    fillForm('Hank', '5556667777', '2026-09-01');
    const personSelect = formElement.querySelector('[name="person"]');
    personSelect.innerHTML = '<option value="4" selected>4 Person</option>';

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();
    submitForm();
    await flushPromises();

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/reservations',
      expect.objectContaining({
        body: JSON.stringify({
          name: 'Hank',
          phone: '5556667777',
          guests: '4',
          date: '2026-09-01',
          time: '08:00pm',
          message: ''
        })
      })
    );
  });

  test('fails validation if time selection is empty', () => {
    fillForm('John Doe', '1234567890', '2026-05-10');
    formElement.querySelector('[name="time"]').innerHTML = '<option value="">Select Time</option>';
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('handles submit gracefully when message container is absent from DOM', async () => {
    msgElement.remove();

    fillForm('John Doe', '1234567890', '2026-05-10');
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();

    expect(() => submitForm()).not.toThrow();
    await flushPromises();
    expect(global.fetch).toHaveBeenCalled();
  });

  test('handles null API error response body gracefully', async () => {
    fillForm('Null Body', '1111111111', '2026-10-10');

    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => null
    });

    loadScript();

    submitForm();
    await flushPromises();

    expect(msgElement.textContent).toBe('Something went wrong. Please try again.');
  });

  test('shows correct color style when setting validation error message', () => {
    loadScript();
    submitForm();
    expect(msgElement.style.color).toBe('rgb(244, 67, 54)');
  });

  test('shows correct color style when setting success message', async () => {
    fillForm('Color Test', '1234567890', '2026-11-11');
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();
    submitForm();
    await flushPromises();

    expect(msgElement.style.color).toBe('rgb(76, 175, 80)');
  });

  test('fails validation if only name is missing', () => {
    fillForm('', '1234567890', '2026-05-10');
    loadScript();
    submitForm();

    expect(msgElement.textContent).toBe('Please fill your name, phone, date and time.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('uses window.location.origin to construct API endpoint URL', async () => {
    window.location = { origin: 'https://grilli.example.com' };
    fillForm('Custom Origin', '1234567890', '2026-12-01');

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Success' })
    });

    loadScript();
    submitForm();
    await flushPromises();

    expect(global.fetch).toHaveBeenCalledWith(
      'https://grilli.example.com/api/reservations',
      expect.any(Object)
    );
  });

  test('shows correct color style when setting loading message', async () => {
    fillForm('Loading Test', '1234567890', '2026-11-12');
    let resolveNetwork;
    global.fetch.mockReturnValueOnce(new Promise((resolve) => { resolveNetwork = resolve; }));

    loadScript();
    submitForm();

    expect(msgElement.style.color).toBe('rgb(224, 192, 141)');

    resolveNetwork({ ok: true, json: async () => ({ message: 'Success' }) });
    await flushPromises();
  });
});
