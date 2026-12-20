// Clock In Pro's WebView date helpers also run in a normal browser and in Node.
import './time-utils.js';
export const time = globalThis.ClockInProTimeUtils;
export const defaults = {
  userName: '', hourlyRate: 0, overtimeMultiplier: 1.5, currencySymbol: '$',
  standardHoursPerWeek: 40, workWeekStartDay: 0, workWeekEndDay: 6,
  timeFormat: '12', darkMode: false, incomeTaxRate: 0, socialSecurity: 0, medicare: 0, stateTax: 0
};
export const taxKeys = ['incomeTaxRate', 'socialSecurity', 'medicare', 'stateTax'];
export const money = (amount, symbol = '$') => symbol + amount.toFixed(2);
export function duration(hours) {
  const mins = Math.round(hours * 60);
  return Math.floor(mins / 60) + 'h ' + String(mins % 60).padStart(2, '0') + 'm';
}

export function daysInWeek(date, settings) {
  const first = settings.workWeekStartDay;
  // Include all seven days, including shifts on a normally scheduled day off.
  const { startOfWeek, endOfWeek } = time.getWeekRange(date, first, (first + 6) % 7);
  return [time.formatDateKey(startOfWeek), time.formatDateKey(endOfWeek)];
}
export function pay(hours, overtime, settings, deductions = [], hasEntries = false) {
  const regular = hours - overtime;
  const base = settings.hourlyRate * regular;
  const extra = settings.hourlyRate * settings.overtimeMultiplier * overtime;
  const gross = base + extra;
  const tax = taxKeys.reduce((sum, key) => sum + Number(settings[key] || 0), 0) * gross / 100;
  const other = deductions.reduce((total, d) => total + (d.type === 'fixed'
    ? (hasEntries ? d.amount : 0) : gross * d.amount / 100), 0);
  return {hours, overtime, regular, base, extra, gross, tax, other, net: gross - tax - other};
}

// Allocate overtime chronologically in each week before applying a monthly or custom filter.
export function earnings(state, [from, to]) {
  const {settings, timeEntries, deductions} = state;
  let hours = 0, overtime = 0, accumulated = 0, last = '';
  let hasEntries = false;
  const first = daysInWeek(time.parseDateKey(from), settings)[0];
  const entries = timeEntries.filter(e => e.date >= first && e.date <= to).sort((a,b) => a.date.localeCompare(b.date));
  for (const entry of entries) {
    if (entry.date > last) {
      last = daysInWeek(time.parseDateKey(entry.date), settings)[1];
      accumulated = 0;
    }
    const worked = time.calculateWorkedHours(entry);
    const remaining = Math.max(0, settings.standardHoursPerWeek - accumulated);
    accumulated += worked;
    if (entry.date >= from) {
      hours += worked;
      overtime += Math.max(0, worked - remaining);
      hasEntries = true;
    }
  }
  return pay(hours, overtime, settings, deductions, hasEntries);
}

function check(ok, message = 'This file is not a valid Clock In Pro backup.') {
  if (!ok) throw new Error(message);
}
const numeric = (n, max = 1e8) => Number.isFinite(n) && n >= 0 && n <= max;
const stamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
export function validateEntry(input) {
  const e = {...input};
  delete e.id;
  check(time.parseDateKey(e.date) && stamp(e.clockIn) && stamp(e.clockOut));
  const start = Date.parse(e.clockIn), end = Date.parse(e.clockOut);
  check(end > start, 'Clock out must be after clock in.');
  check(!e.notes || typeof e.notes === 'string');
  check(!e.timeZone || typeof e.timeZone === 'string');
  e.notes ||= '';
  if (e.timeZone) new Intl.DateTimeFormat('en', {timeZone: e.timeZone});
  e.breaks ??= [];
  check(Array.isArray(e.breaks));
  if (!e.breaks.length && e.breakStartTime && e.breakEndTime) {
    e.breaks = [{startTime:e.breakStartTime, endTime:e.breakEndTime}];
  }
  e.breaks.sort((a,b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  let previous = start;
  for (const b of e.breaks) {
    check(stamp(b.startTime) && stamp(b.endTime));
    const x = Date.parse(b.startTime), y = Date.parse(b.endTime);
    check(x < y && x >= start && y <= end, 'Each break must start and end within the shift.');
    check(x >= previous, 'Breaks cannot overlap.');
    previous = y;
  }
  if (e.breaks.length) e.breakDurationMinutes = time.calculateTotalBreakMinutes(e.breaks);
  else {
    e.breakDurationMinutes ??= 0;
    check(numeric(e.breakDurationMinutes) && e.breakDurationMinutes * 60000 <= end - start);
  }
  return e;
}

// Adapted from the WebView manual-entry handler. Keep recorded seconds when editing notes.
export function manualEntry(date, start, end, intervals, notes, original) {
  const zone = original?.timeZone || time.getUserTimeZone();
  function instant(value, old, offset) {
    if (old && original.date === date && time.formatStoredTimeForInput(old, {timeZone:zone,utcOffsetMinutes:offset}) === value &&
      start === time.formatStoredTimeForInput(original.clockIn, {timeZone:zone,utcOffsetMinutes:original.clockInOffsetMinutes})) {
      return old;
    }
    const day = end < start && value < start ? time.addDaysToDateKey(date, 1) : date;
    const actual = time.zonedLocalDateTimeToDate(day, value, zone, offset);
    check(actual, 'Check the date and time. A local clock change may skip this time.');
    return actual.toISOString();
  }
  const clockIn = instant(start, original?.clockIn, original?.clockInOffsetMinutes);
  const clockOut = instant(end, original?.clockOut, original?.clockOutOffsetMinutes);
  const breaks = intervals.map(([a,b], i) => {
    const old = original?.breaks[i];
    return {startTime:instant(a,old?.startTime,old?.startOffsetMinutes), endTime:instant(b,old?.endTime,old?.endOffsetMinutes)};
  });
  const local = zone === time.getUserTimeZone();
  return validateEntry({date,clockIn,clockOut,timeZone:zone,notes,breaks,
    clockInOffsetMinutes:local ? new Date(clockIn).getTimezoneOffset() : null,
    clockOutOffsetMinutes:local ? new Date(clockOut).getTimezoneOffset() : null,
    breakDurationMinutes: !original?.breaks.length ? original?.breakDurationMinutes || 0 : 0});
}

export function validateBackup(data) {
  check(Array.isArray(data?.timeEntries) && Array.isArray(data.deductions) &&
    data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings) && 'hourlyRate' in data.settings);
  const settings = {...defaults};
  for (const key of Object.keys(defaults)) {
    if (data.settings[key] == null) continue;
    const value = data.settings[key];
    check(typeof value === typeof defaults[key]);
    if (typeof value === 'number') check(numeric(value, taxKeys.includes(key) ? 100 : 1e8));
    settings[key] = value;
  }
  check([settings.workWeekStartDay,settings.workWeekEndDay].every(day => Number.isInteger(day) && numeric(day,6)));
  check(['12','24'].includes(settings.timeFormat) && settings.currencySymbol.length <= 8 && settings.overtimeMultiplier >= 1);
  const deductions = data.deductions.map(({name,type,amount}) => {
    check(typeof name === 'string' && ['fixed','percentage'].includes(type) && numeric(amount, type === 'percentage' ? 100 : 1e8));
    return {name,type,amount};
  });
  return {timeEntries:data.timeEntries.map(validateEntry), settings, deductions};
}
