/**
 * Rule-based "AI" logic for the Smart Campus system.
 * These are deterministic, explainable heuristics that stand in for
 * trained ML models. They can later be swapped for real models
 * (e.g. a Python microservice) without changing the API contracts.
 */

// ---------- Attendance ----------
function calculateAttendancePercentage(records) {
  if (!records || records.length === 0) return 0;
  const present = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  return Math.round((present / records.length) * 10000) / 100; // 2 decimal places
}

function predictAttendanceShortage(percentage, threshold = 80) {
  const gap = threshold - percentage;
  if (percentage >= threshold) {
    return { atRisk: false, severity: 'safe', message: 'Attendance is within safe limits.' };
  }
  if (gap <= 5) {
    return { atRisk: true, severity: 'low', message: 'Slightly below threshold. Attend regularly to recover.' };
  }
  if (gap <= 15) {
    return { atRisk: true, severity: 'medium', message: 'Moderate shortage risk. Immediate improvement needed.' };
  }
  return { atRisk: true, severity: 'high', message: 'High shortage risk. May be debarred from exams.' };
}

function buildRiskProfile({ attendancePercentage = 0, assignmentScore = 100, internalMarksPercentage = 0, fineCount = 0, leaveCount = 0 }) {
  let riskScore = 0;
  const reasons = [];

  if (attendancePercentage < 80) {
    riskScore += (80 - attendancePercentage) * 0.75;
    reasons.push('Attendance is below the 80% minimum threshold.');
  }
  if (assignmentScore < 75) {
    riskScore += (75 - assignmentScore) * 0.6;
    reasons.push('Assignment completion is below the expected benchmark.');
  }
  if (internalMarksPercentage < 60) {
    riskScore += (60 - internalMarksPercentage) * 0.7;
    reasons.push('Academic performance in internal assessments is declining.');
  }
  if (fineCount > 0) {
    riskScore += fineCount * 4;
    reasons.push('Disciplinary records indicate repeated concerns.');
  }
  if (leaveCount > 2) {
    riskScore += leaveCount * 3;
    reasons.push('Leave history suggests frequent absenteeism or missed learning time.');
  }

  riskScore = Math.min(100, Math.round(riskScore));

  let riskCategory = 'low';
  if (riskScore >= 70) riskCategory = 'high';
  else if (riskScore >= 40) riskCategory = 'medium';

  const recommendations = [];
  if (attendancePercentage < 80) recommendations.push('Attend all classes regularly and recover missed sessions.');
  if (assignmentScore < 75) recommendations.push('Submit pending assignments on time and seek tutor help if needed.');
  if (internalMarksPercentage < 60) recommendations.push('Schedule academic support sessions for weak subjects.');
  if (fineCount > 0) recommendations.push('Maintain discipline and clear pending fines promptly.');
  if (leaveCount > 2) recommendations.push('Reduce unnecessary leaves and consult the faculty advisor.');
  if (recommendations.length === 0) recommendations.push('Maintain current performance and continue regular study habits.');

  return { riskScore, riskCategory, reasons, recommendations };
}

/**
 * Time-window based late-entry detection.
 * Example (defaults): class starts 9:00 AM
 *   - check-in within 10 min of start (by 9:10)  -> present
 *   - check-in within next 10 min (9:10-9:20)    -> late
 *   - check-in after that, or no check-in at all -> absent
 *
 * @param {Date|string} classStartTime - scheduled class start time
 * @param {Date|string|null} checkInTime - when the student checked in (null/undefined = never checked in)
 * @param {number} presentWindowMin - minutes after start still counted "present"
 * @param {number} lateWindowMin - minutes after start still counted "late" (beyond presentWindowMin)
 */
function determineAttendanceStatus(classStartTime, checkInTime, presentWindowMin = 10, lateWindowMin = 20) {
  if (!checkInTime) return 'absent';

  const start = new Date(classStartTime).getTime();
  const checkIn = new Date(checkInTime).getTime();
  const diffMinutes = (checkIn - start) / (1000 * 60);

  if (diffMinutes < 0) return 'present'; // arrived early
  if (diffMinutes <= presentWindowMin) return 'present';
  if (diffMinutes <= lateWindowMin) return 'late';
  return 'absent';
}

// ---------- Assignments ----------
function predictAssignmentCompletion({ totalAssigned, submittedOnTime, submittedLate, missed }) {
  if (totalAssigned === 0) return { score: 100, risk: 'none' };
  const score = Math.round(((submittedOnTime + submittedLate * 0.5) / totalAssigned) * 100);
  let risk = 'low';
  if (score < 50) risk = 'high';
  else if (score < 75) risk = 'medium';
  return { score, risk, missed };
}

function predictDeadlineMissRisk({ pastLateCount, pastMissedCount, totalPast }) {
  if (totalPast === 0) return { risk: 'low', probability: 0.1 };
  const badRatio = (pastLateCount + pastMissedCount) / totalPast;
  let risk = 'low';
  if (badRatio > 0.5) risk = 'high';
  else if (badRatio > 0.25) risk = 'medium';
  return { risk, probability: Math.round(badRatio * 100) / 100 };
}

// ---------- Fines ----------
function detectDuplicateFine(existingFines, { student, reason, date }) {
  const sameDay = new Date(date).toDateString();
  return existingFines.some(
    (f) => f.student.toString() === student.toString() && f.reason === reason && new Date(f.date).toDateString() === sameDay
  );
}

function detectRepeatOffender(fineHistory, windowDays = 90) {
  const cutoff = Date.now() - windowDays * 24 * 60 * 60 * 1000;
  const recent = fineHistory.filter((f) => new Date(f.date).getTime() >= cutoff);
  return {
    isRepeatOffender: recent.length >= 3,
    countInWindow: recent.length,
  };
}

// ---------- Leave recommendation ----------
function recommendLeaveAction({ attendancePercentage, previousLeaveCount, hasUpcomingInternal, hasLabSchedule }) {
  if (attendancePercentage < 65) {
    return {
      label: 'High Attendance Risk',
      details: { reason: 'Attendance already below 65%. Approving leave may push below eligibility.' },
    };
  }
  if (hasUpcomingInternal || hasLabSchedule) {
    return {
      label: 'Review Required',
      details: { reason: 'Leave overlaps with an internal exam or lab session. Manual review suggested.' },
    };
  }
  if (previousLeaveCount > 5) {
    return {
      label: 'Review Required',
      details: { reason: 'Student has taken frequent leaves this semester.' },
    };
  }
  return {
    label: 'Recommended to Approve',
    details: { reason: 'Attendance is healthy and no schedule conflicts detected.' },
  };
}

// ---------- Digital Twin composite scores ----------
function calculatePerformanceScore({ attendancePercentage, assignmentScore, internalMarksPercentage }) {
  // weighted average
  const score =
    attendancePercentage * 0.3 + assignmentScore * 0.3 + internalMarksPercentage * 0.4;
  return Math.round(score * 100) / 100;
}

function calculateDisciplineScore({ fineCount, repeatOffender }) {
  let score = 100 - fineCount * 5;
  if (repeatOffender) score -= 15;
  return Math.max(0, Math.round(score));
}

function calculateRiskScore({ attendancePercentage, assignmentScore, internalMarksPercentage, fineCount, leaveCount = 0 }) {
  return buildRiskProfile({
    attendancePercentage,
    assignmentScore,
    internalMarksPercentage,
    fineCount,
    leaveCount,
  }).riskScore;
}

function calculatePlacementReadiness({ performanceScore, disciplineScore, riskScore, skillScore = 70 }) {
  const readiness = performanceScore * 0.4 + disciplineScore * 0.2 + skillScore * 0.3 - riskScore * 0.1;
  return Math.max(0, Math.min(100, Math.round(readiness)));
}

function classifyDropoutRisk(riskScore) {
  if (riskScore >= 70) return 'high';
  if (riskScore >= 40) return 'medium';
  return 'low';
}

// ---------- Time-window based attendance classification (live session) ----------
// Used by the "Start Attendance Session" flow: faculty opens a session at class
// start time; students marked within `presentWindowMinutes` are Present,
// within `lateWindowMinutes` are Late, after that (or never marked) are Absent.
function classifyAttendanceByTime(sessionStartedAt, markedAt = new Date(), presentWindowMinutes = 10, lateWindowMinutes = 20) {
  const diffMinutes = (new Date(markedAt).getTime() - new Date(sessionStartedAt).getTime()) / 60000;
  if (diffMinutes <= presentWindowMinutes) return 'present';
  if (diffMinutes <= lateWindowMinutes) return 'late';
  return 'absent';
}

// AI: flag students with unusually frequent leave requests (e.g. 4+ in the last 60 days)
function detectFrequentLeaves(leaveHistory, windowDays = 60, thresholdCount = 4) {
  const cutoff = Date.now() - windowDays * 24 * 60 * 60 * 1000;
  const recent = leaveHistory.filter((l) => new Date(l.createdAt || l.fromDate).getTime() >= cutoff);
  return {
    isFrequent: recent.length >= thresholdCount,
    countInWindow: recent.length,
  };
}

// AI: predict whether an upcoming leave would push attendance below the 80% threshold
function predictShortageFromLeave({ currentPresentDays, currentTotalDays, leaveDurationDays }) {
  const projectedTotal = currentTotalDays + leaveDurationDays;
  const projectedPercentage = projectedTotal > 0 ? Math.round((currentPresentDays / projectedTotal) * 10000) / 100 : 100;
  return {
    projectedPercentage,
    willBreachThreshold: projectedPercentage < 80,
  };
}

module.exports = {
  calculateAttendancePercentage,
  predictAttendanceShortage,
  buildRiskProfile,
  determineAttendanceStatus,
  predictAssignmentCompletion,
  predictDeadlineMissRisk,
  detectDuplicateFine,
  detectRepeatOffender,
  recommendLeaveAction,
  calculatePerformanceScore,
  calculateDisciplineScore,
  calculateRiskScore,
  calculatePlacementReadiness,
  classifyDropoutRisk,
  classifyAttendanceByTime,
  detectFrequentLeaves,
  predictShortageFromLeave,
};
