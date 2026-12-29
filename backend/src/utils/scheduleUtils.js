// Convert "HH:MM" to minutes since midnight
function toMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return NaN;
  const parts = timeStr.split(':');
  if (parts.length !== 2) return NaN;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return NaN;
  }
  return hours * 60 + minutes;
}

function getDayName(dateVal, useUtc = false) {
  const days = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const d = new Date(dateVal);
  return days[useUtc ? d.getUTCDay() : d.getDay()];
}

function sameDate(a, b) {
  if (!a || !b) return false;
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getUTCFullYear() === db.getUTCFullYear() &&
    da.getUTCMonth() === db.getUTCMonth() &&
    da.getUTCDate() === db.getUTCDate()
  );
}

function timesOverlap(startA, endA, startB, endB) {
  const sa = toMinutes(startA);
  const ea = toMinutes(endA);
  const sb = toMinutes(startB);
  const eb = toMinutes(endB);
  return sa < eb && sb < ea;
}

function scheduleDatesOverlap(s1, s2) {
  if (s1.date && s2.date && (!s1.isRecurring && !s2.isRecurring)) {
    return sameDate(s1.date, s2.date);
  }
  if (s1.isRecurring && s2.isRecurring) {
    const days1 = s1.recurringDays || [];
    const days2 = s2.recurringDays || [];
    return days1.some((d) => days2.includes(d));
  }
  const recurring = s1.isRecurring ? s1 : s2;
  const single = s1.isRecurring ? s2 : s1;
  if (!single.date) return false;
  const singleDayName = getDayName(single.date, true);
  return (recurring.recurringDays || []).includes(singleDayName);
}

async function findScheduleConflicts(Schedule, candidate, excludeId = null) {
  const query = {
    status: { $ne: 'Cancelled' },
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const candidateStudentIds = (candidate.students || []).map((id) => String(id));
  const candidateTrainerId = candidate.trainer ? String(candidate.trainer) : null;
  const candidateSpecialistId = candidate.specialist
    ? String(candidate.specialist)
    : null;

  const existing = await Schedule.find(query)
    .populate('students', 'name studentId')
    .populate('trainer', 'name trainerId')
    .populate('specialist', 'name doctorId')
    .populate('trainingMethod', 'name');

  const conflicts = [];
  for (const item of existing) {
    if (!scheduleDatesOverlap(candidate, item)) continue;
    if (!timesOverlap(candidate.startTime, candidate.endTime, item.startTime, item.endTime)) {
      continue;
    }

    const itemStudentIds = (item.students || []).map((s) => String(s._id || s));
    const overlappingStudents = itemStudentIds.filter((id) =>
      candidateStudentIds.includes(id)
    );

    const trainerConflict =
      candidateTrainerId &&
      item.trainer &&
      String(item.trainer._id || item.trainer) === candidateTrainerId;

    const specialistConflict =
      candidateSpecialistId &&
      item.specialist &&
      String(item.specialist._id || item.specialist) === candidateSpecialistId;

    if (overlappingStudents.length > 0) {
      const names = (item.students || [])
        .filter((s) => overlappingStudents.includes(String(s._id)))
        .map((s) => s.name)
        .join(', ');
      conflicts.push(
        `Student conflict (${names}) with "${item.trainingMethod?.name || 'session'}" at ${item.startTime}-${item.endTime}`
      );
    }

    if (trainerConflict) {
      conflicts.push(
        `Trainer conflict (${item.trainer?.name || 'Trainer'}) with "${item.trainingMethod?.name || 'session'}" at ${item.startTime}-${item.endTime}`
      );
    }

    if (specialistConflict) {
      conflicts.push(
        `Specialist conflict (${item.specialist?.name || 'Specialist'}) with "${item.trainingMethod?.name || 'session'}" at ${item.startTime}-${item.endTime}`
      );
    }
  }

  return conflicts;
}

module.exports = {
  toMinutes,
  getDayName,
  sameDate,
  timesOverlap,
  scheduleDatesOverlap,
  findScheduleConflicts,
};
