const test = require('node:test');
const assert = require('node:assert/strict');
const { validateBookingInput, bookingCost, weekdayForDate } = require('../utils/booking');

const validBooking = {
  date: '2099-06-15', startTime: '09:30', endTime: '12:00', childrenCount: 2
};

test('accepts a valid booking and computes a rounded hourly cost', () => {
  assert.equal(validateBookingInput(validBooking), null);
  assert.equal(bookingCost('09:30', '12:00', 500), 1250);
});

test('rejects malformed dates, invalid times, non-positive duration, and invalid child counts', () => {
  assert.match(validateBookingInput({ ...validBooking, date: '2099-02-30' }), /valid booking date/);
  assert.match(validateBookingInput({ ...validBooking, startTime: '9am' }), /HH:mm/);
  assert.match(validateBookingInput({ ...validBooking, endTime: '09:30' }), /later than start time/);
  assert.match(validateBookingInput({ ...validBooking, childrenCount: 0 }), /At least one child/);
});

test('maps UTC date weekdays to the sitter availability keys', () => {
  assert.equal(weekdayForDate('2026-12-07'), 'mon');
});
