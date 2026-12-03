const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats a numeric amount into Indonesian Rupiah format: "Rp 3,500,000".
 */
export function formatCurrency(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `Rp ${formatted}`;
}

/**
 * Formats an ISO date string or YYYY-MM-DD into "26 Nov 2025".
 */
export function formatDate(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return String(dateInput);
  const day = date.getDate().toString().padStart(2, '0');
  const month = MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Formats an ISO date string into 24h time "10:05".
 */
export function formatTime(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const hours = date.getHours().toString().padStart(2, '0');
  const mins = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${mins}`;
}

/**
 * Formats date and time together: "26 Nov 2025 • 10:05".
 */
export function formatDateTime(dateInput: string | Date): string {
  return `${formatDate(dateInput)} • ${formatTime(dateInput)}`;
}

/**
 * Generates a unique booking code: #MPDYYYYMMDD-XXX
 */
export function generateBookingCode(existingCodes: string[] = []): string {
  const now = new Date();
  const yyyy = now.getFullYear().toString();
  const mm = (now.getMonth() + 1).toString().padStart(2, '0');
  const dd = now.getDate().toString().padStart(2, '0');
  const datePart = `${yyyy}${mm}${dd}`;

  let seq = existingCodes.length + 1;
  let candidate = `#MPD${datePart}-${seq.toString().padStart(3, '0')}`;
  while (existingCodes.includes(candidate)) {
    seq += 1;
    candidate = `#MPD${datePart}-${seq.toString().padStart(3, '0')}`;
  }
  return candidate;
}

/** Adds N working days (skipping Sundays) to a YYYY-MM-DD or ISO date. */
export function addWorkingDays(startDate: string | Date, days: number): string {
  const date = typeof startDate === 'string' ? new Date(startDate) : new Date(startDate);
  let remaining = Math.max(1, Math.ceil(days));
  while (remaining > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) {
      remaining -= 1;
    }
  }
  return date.toISOString().slice(0, 10);
}
