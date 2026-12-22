const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function validateBookingInput({ date, startTime, endTime, childrenCount }) {
  if (!date || Number.isNaN(Date.parse(date))) return 'A valid booking date is required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Date must use YYYY-MM-DD format';
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (parsedDate.toISOString().slice(0, 10) !== date) return 'A valid booking date is required';
  if (parsedDate < new Date(new Date().toISOString().slice(0, 10))) return 'Booking date cannot be in the past';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime || '')) {
    return 'Start and end times must use 24-hour HH:mm format';
  }
  if (endTime <= startTime) return 'End time must be later than start time';
  if (!Number.isInteger(Number(childrenCount)) || Number(childrenCount) < 1) return 'At least one child is required';
  return null;
}

function bookingCost(startTime, endTime, hourlyRate) {
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);
  const hours = ((endHour * 60 + endMinute) - (startHour * 60 + startMinute)) / 60;
  return Math.round(hours * hourlyRate * 100) / 100;
}

function weekdayForDate(date) {
  return DAY_NAMES[new Date(`${date}T00:00:00.000Z`).getUTCDay()];
}

module.exports = { validateBookingInput, bookingCost, weekdayForDate };
