export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function getErrorMessage(err) {
  return (
    err?.response?.data?.message ||
    err?.message ||
    'An unexpected error occurred.'
  );
}

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const ASSESSMENT_OPTIONS = [
  'Independent',
  'Prompting required',
  'Partial assistance',
  'Full assistance',
  'Not assessed',
  'Not applicable',
  'Declined',
];

export const ATTENDANCE_STATUSES = [
  'Present',
  'Absent',
  'Completed',
  'Partially completed',
  'Cancelled',
  'Declined',
];
