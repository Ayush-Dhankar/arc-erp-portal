import React from 'react';

export default function StatusBadge({ status }) {
  if (!status) return <span className="badge">—</span>;
  const s = String(status);
  let cls = 'badge';
  if (
    [
      'Active',
      'Completed',
      'Present',
      'Independent',
      'Independently',
      'Replied',
      'Scheduled',
      'Approved',
      'Validated',
      'Achieved',
      'Mostly Independent',
      'Live',
    ].includes(s)
  ) {
    cls += ' badge-green';
  } else if (
    [
      'Inactive',
      'Archived',
      'Absent',
      'Cancelled',
      'Rejected',
      'Full assistance',
      'With substantial assistance',
      'Unable to perform currently',
      'Substantial Support Recommended',
    ].includes(s)
  ) {
    cls += ' badge-red';
  } else if (
    [
      'Pending',
      'Pending Approval',
      'Needs Info',
      'Needs Support',
      'Requested',
      'Partially completed',
      'Partially Completed',
      'Prompting required',
      'With minimal assistance',
      'With moderate assistance',
      'Partial assistance',
      'Minimal Support Recommended',
      'Moderate Support Recommended',
      'Open',
      'Rescheduled',
      'In Progress',
      'Progressing',
    ].includes(s)
  ) {
    cls += ' badge-yellow';
  } else if (['Assigned', 'Closed', 'Draft'].includes(s)) {
    cls += ' badge-blue';
  }
  return <span className={cls}>{s}</span>;
}
