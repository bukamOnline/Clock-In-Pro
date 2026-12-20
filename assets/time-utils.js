(function(root, factory) {
    const api = factory();

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }

    root.ClockInProTimeUtils = api;
})(
    typeof globalThis !== 'undefined' ? globalThis : this,
    function() {
        const MS_PER_MINUTE = 60 * 1000;
        const MS_PER_HOUR = 60 * MS_PER_MINUTE;
        const DEFAULT_LOCALE = 'en-US';

        function isFiniteNumber(value) {
            return typeof value === 'number' && Number.isFinite(value);
        }

        function normalizeDay(day) {
            const numericDay = Number(day);

            if (!Number.isFinite(numericDay)) {
                return 0;
            }

            return ((Math.trunc(numericDay) % 7) + 7) % 7;
        }

        function workWeekLengthInDays(startDay, endDay) {
            const normalizedStart = normalizeDay(startDay);
            const distance = (normalizeDay(endDay) - normalizedStart + 7) % 7;

            return distance === 0 ? 7 : distance + 1;
        }

        function isDayWithinWorkWeek(day, startDay, endDay) {
            const normalizedStart = normalizeDay(startDay);
            const distanceFromStart = (normalizeDay(day) - normalizedStart + 7) % 7;

            return distanceFromStart < workWeekLengthInDays(startDay, endDay);
        }

        function parseDateKey(dateString) {
            if (typeof dateString !== 'string') {
                return null;
            }

            const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);

            if (!match) {
                return null;
            }

            const year = Number(match[1]);
            const month = Number(match[2]);
            const day = Number(match[3]);
            const date = new Date(year, month - 1, day, 0, 0, 0, 0);

            if (
                date.getFullYear() !== year ||
                date.getMonth() !== month - 1 ||
                date.getDate() !== day
            ) {
                return null;
            }

            return date;
        }

        function formatDateKey(date) {
            if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
                return '';
            }

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');

            return year + '-' + month + '-' + day;
        }

        function addDays(date, days) {
            const result = new Date(date.getTime());
            result.setDate(result.getDate() + days);
            return result;
        }

        function addDaysToDateKey(dateString, days) {
            const date = parseDateKey(dateString);

            if (!date) {
                return '';
            }

            return formatDateKey(addDays(date, days));
        }

        function timeStringToMinutes(timeString) {
            if (typeof timeString !== 'string') {
                return Number.NaN;
            }

            const parts = timeString.split(':').map(Number);

            if (parts.length < 2 || parts.some(Number.isNaN)) {
                return Number.NaN;
            }

            return parts[0] * 60 + parts[1];
        }

        function compareTimeStrings(left, right) {
            return timeStringToMinutes(left) - timeStringToMinutes(right);
        }

        function getWeekRange(date, startDay, endDay) {
            const currentDate = new Date(date);
            const currentDay = currentDate.getDay();
            const normalizedStart = normalizeDay(startDay);
            const daysFromStart = (currentDay - normalizedStart + 7) % 7;
            const startOfWeek = new Date(currentDate);

            startOfWeek.setDate(currentDate.getDate() - daysFromStart);
            startOfWeek.setHours(0, 0, 0, 0);

            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + workWeekLengthInDays(startDay, endDay) - 1);
            endOfWeek.setHours(23, 59, 59, 999);

            return { startOfWeek, endOfWeek };
        }

        function startOfMonth(date) {
            return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
        }

        function endOfMonth(date) {
            return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
        }

        function startOfYear(date) {
            return new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
        }

        function endOfYear(date) {
            return new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
        }

        function countWorkDaysInRange(startDate, endDate, startDay, endDay) {
            if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
                return 0;
            }

            if (!(endDate instanceof Date) || Number.isNaN(endDate.getTime())) {
                return 0;
            }

            if (endDate < startDate) {
                return 0;
            }

            const cursor = new Date(
                startDate.getFullYear(),
                startDate.getMonth(),
                startDate.getDate(),
                0,
                0,
                0,
                0
            );
            const inclusiveEnd = new Date(
                endDate.getFullYear(),
                endDate.getMonth(),
                endDate.getDate(),
                0,
                0,
                0,
                0
            );
            let count = 0;

            while (cursor <= inclusiveEnd) {
                if (isDayWithinWorkWeek(cursor.getDay(), startDay, endDay)) {
                    count += 1;
                }

                cursor.setDate(cursor.getDate() + 1);
            }

            return count;
        }

        function calculateStandardHoursForRange(startDate, endDate, standardHoursPerWeek, startDay, endDay) {
            const weeklyHours = Number(standardHoursPerWeek);

            if (!Number.isFinite(weeklyHours) || weeklyHours <= 0) {
                return 0;
            }

            const workDaysPerWeek = workWeekLengthInDays(startDay, endDay);

            if (workDaysPerWeek <= 0) {
                return 0;
            }

            const workDaysInRange = countWorkDaysInRange(startDate, endDate, startDay, endDay);

            return (weeklyHours / workDaysPerWeek) * workDaysInRange;
        }

        function getUserTimeZone() {
            try {
                return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
            } catch (error) {
                return null;
            }
        }

        function asDate(value) {
            const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);

            return Number.isNaN(date.getTime()) ? null : date;
        }

        function formatTimeWithComponents(hours, minutes, format) {
            if (format === '24') {
                return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0');
            }

            const ampm = hours >= 12 ? 'PM' : 'AM';
            const hours12 = hours % 12 || 12;

            return String(hours12).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ' ' + ampm;
        }

        function getAdjustedDateForOffset(date, utcOffsetMinutes) {
            return new Date(date.getTime() - utcOffsetMinutes * MS_PER_MINUTE);
        }

        function formatStoredTime(value, format, options) {
            const date = asDate(value);

            if (!date) {
                return '';
            }

            const resolvedOptions = options || {};
            const locale = resolvedOptions.locale || DEFAULT_LOCALE;
            const timeZone = resolvedOptions.timeZone || null;

            if (timeZone && typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
                try {
                    return new Intl.DateTimeFormat(locale, {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: format !== '24',
                        timeZone: timeZone
                    }).format(date);
                } catch (error) {
                    // Fall back to offset or local formatting below.
                }
            }

            if (isFiniteNumber(resolvedOptions.utcOffsetMinutes)) {
                const adjustedDate = getAdjustedDateForOffset(date, resolvedOptions.utcOffsetMinutes);

                return formatTimeWithComponents(
                    adjustedDate.getUTCHours(),
                    adjustedDate.getUTCMinutes(),
                    format
                );
            }

            return formatTimeWithComponents(date.getHours(), date.getMinutes(), format);
        }

        function getFormatterParts(date, formatter) {
            const parts = formatter.formatToParts(date);
            const values = {};

            parts.forEach(function(part) {
                if (part.type !== 'literal') {
                    values[part.type] = part.value;
                }
            });

            return values;
        }

        function formatStoredTimeForInput(value, options) {
            const date = asDate(value);

            if (!date) {
                return '';
            }

            const resolvedOptions = options || {};
            const timeZone = resolvedOptions.timeZone || null;

            if (timeZone && typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
                try {
                    const formatter = new Intl.DateTimeFormat('en-CA', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                        timeZone: timeZone
                    });
                    const values = getFormatterParts(date, formatter);

                    return values.hour + ':' + values.minute;
                } catch (error) {
                    // Fall back to offset or local formatting below.
                }
            }

            if (isFiniteNumber(resolvedOptions.utcOffsetMinutes)) {
                const adjustedDate = getAdjustedDateForOffset(date, resolvedOptions.utcOffsetMinutes);

                return (
                    String(adjustedDate.getUTCHours()).padStart(2, '0') +
                    ':' +
                    String(adjustedDate.getUTCMinutes()).padStart(2, '0')
                );
            }

            return (
                String(date.getHours()).padStart(2, '0') +
                ':' +
                String(date.getMinutes()).padStart(2, '0')
            );
        }

        function getZonedDateTimeParts(date, timeZone) {
            try {
                const formatter = new Intl.DateTimeFormat('en-CA', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false,
                    timeZone: timeZone
                });
                const values = getFormatterParts(date, formatter);

                return {
                    year: Number(values.year),
                    month: Number(values.month),
                    day: Number(values.day),
                    hour: Number(values.hour),
                    minute: Number(values.minute),
                    second: Number(values.second)
                };
            } catch (error) {
                return null;
            }
        }

        function partsEqual(left, right) {
            return !!left &&
                !!right &&
                left.year === right.year &&
                left.month === right.month &&
                left.day === right.day &&
                left.hour === right.hour &&
                left.minute === right.minute;
        }

        function diffPartsInMinutes(actual, desired) {
            const actualUtc = Date.UTC(
                actual.year,
                actual.month - 1,
                actual.day,
                actual.hour,
                actual.minute,
                0,
                0
            );
            const desiredUtc = Date.UTC(
                desired.year,
                desired.month - 1,
                desired.day,
                desired.hour,
                desired.minute,
                0,
                0
            );

            return Math.round((desiredUtc - actualUtc) / MS_PER_MINUTE);
        }

        function zonedLocalDateTimeToDate(dateString, timeString, timeZone, preferredOffsetMinutes) {
            const baseDate = parseDateKey(dateString);

            if (!baseDate || typeof timeString !== 'string') {
                return null;
            }

            const timeParts = timeString.split(':').map(Number);

            if (timeParts.length < 2 || timeParts.some(Number.isNaN)) {
                return null;
            }

            const desiredParts = {
                year: baseDate.getFullYear(),
                month: baseDate.getMonth() + 1,
                day: baseDate.getDate(),
                hour: timeParts[0],
                minute: timeParts[1]
            };

            if (!timeZone) {
                if (isFiniteNumber(preferredOffsetMinutes)) {
                    return new Date(
                        Date.UTC(
                            desiredParts.year,
                            desiredParts.month - 1,
                            desiredParts.day,
                            desiredParts.hour,
                            desiredParts.minute,
                            0,
                            0
                        ) + preferredOffsetMinutes * MS_PER_MINUTE
                    );
                }

                const localDate = new Date(
                    desiredParts.year,
                    desiredParts.month - 1,
                    desiredParts.day,
                    desiredParts.hour,
                    desiredParts.minute,
                    0,
                    0
                );

                return Number.isNaN(localDate.getTime()) ? null : localDate;
            }

            let utcGuess = Date.UTC(
                desiredParts.year,
                desiredParts.month - 1,
                desiredParts.day,
                desiredParts.hour,
                desiredParts.minute,
                0,
                0
            );

            if (isFiniteNumber(preferredOffsetMinutes)) {
                utcGuess += preferredOffsetMinutes * MS_PER_MINUTE;
            }

            for (let index = 0; index < 4; index += 1) {
                const candidate = new Date(utcGuess);
                const actualParts = getZonedDateTimeParts(candidate, timeZone);

                if (!actualParts) {
                    return null;
                }

                if (partsEqual(actualParts, desiredParts)) {
                    return candidate;
                }

                utcGuess += diffPartsInMinutes(actualParts, desiredParts) * MS_PER_MINUTE;
            }

            const finalCandidate = new Date(utcGuess);
            const finalParts = getZonedDateTimeParts(finalCandidate, timeZone);

            return partsEqual(finalParts, desiredParts) ? finalCandidate : null;
        }

        function calculateBreakDurationMs(breaks) {
            if (!Array.isArray(breaks)) {
                return 0;
            }

            return breaks.reduce(function(total, brk) {
                if (!brk || !brk.startTime || !brk.endTime) {
                    return total;
                }

                const start = new Date(brk.startTime).getTime();
                const end = new Date(brk.endTime).getTime();

                if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
                    return total;
                }

                return total + (end - start);
            }, 0);
        }

        function calculateTotalBreakMinutes(breaks) {
            return Math.round(calculateBreakDurationMs(breaks) / MS_PER_MINUTE);
        }

        function calculateWorkedHours(entryOrClockIn, clockOut, breakDurationMinutes) {
            let clockInValue = entryOrClockIn;
            let clockOutValue = clockOut;
            let breakMs = Number(breakDurationMinutes || 0) * MS_PER_MINUTE;

            if (
                entryOrClockIn &&
                typeof entryOrClockIn === 'object' &&
                !Array.isArray(entryOrClockIn) &&
                ('clockIn' in entryOrClockIn || 'clockOut' in entryOrClockIn)
            ) {
                const entry = entryOrClockIn;
                clockInValue = entry.clockIn;
                clockOutValue = entry.clockOut;
                breakMs = Array.isArray(entry.breaks) && entry.breaks.length > 0
                    ? calculateBreakDurationMs(entry.breaks)
                    : Number(entry.breakDurationMinutes || 0) * MS_PER_MINUTE;
            }

            const timeIn = new Date(clockInValue).getTime();
            const timeOut = new Date(clockOutValue).getTime();

            if (!Number.isFinite(timeIn) || !Number.isFinite(timeOut)) {
                return 0;
            }

            return Math.max(0, (timeOut - timeIn - breakMs) / MS_PER_HOUR);
        }

        return {
            DEFAULT_LOCALE: DEFAULT_LOCALE,
            addDaysToDateKey: addDaysToDateKey,
            calculateBreakDurationMs: calculateBreakDurationMs,
            calculateStandardHoursForRange: calculateStandardHoursForRange,
            calculateTotalBreakMinutes: calculateTotalBreakMinutes,
            calculateWorkedHours: calculateWorkedHours,
            compareTimeStrings: compareTimeStrings,
            countWorkDaysInRange: countWorkDaysInRange,
            endOfMonth: endOfMonth,
            endOfYear: endOfYear,
            formatDateKey: formatDateKey,
            formatStoredTime: formatStoredTime,
            formatStoredTimeForInput: formatStoredTimeForInput,
            getUserTimeZone: getUserTimeZone,
            getWeekRange: getWeekRange,
            isDayWithinWorkWeek: isDayWithinWorkWeek,
            normalizeDay: normalizeDay,
            parseDateKey: parseDateKey,
            startOfMonth: startOfMonth,
            startOfYear: startOfYear,
            timeStringToMinutes: timeStringToMinutes,
            workWeekLengthInDays: workWeekLengthInDays,
            zonedLocalDateTimeToDate: zonedLocalDateTimeToDate
        };
    }
);
