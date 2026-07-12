const test = require('node:test');
const assert = require('node:assert/strict');
const { buildRiskProfile } = require('../utils/aiLogic');

test('buildRiskProfile marks low attendance and performance as high risk', () => {
  const profile = buildRiskProfile({
    attendancePercentage: 60,
    assignmentScore: 40,
    internalMarksPercentage: 45,
    fineCount: 3,
    leaveCount: 5,
  });

  assert.equal(profile.riskCategory, 'high');
  assert.equal(profile.riskScore >= 70, true);
  assert.ok(profile.recommendations.length > 0);
});

test('buildRiskProfile returns low risk for healthy metrics', () => {
  const profile = buildRiskProfile({
    attendancePercentage: 90,
    assignmentScore: 85,
    internalMarksPercentage: 80,
    fineCount: 0,
    leaveCount: 0,
  });

  assert.equal(profile.riskCategory, 'low');
  assert.equal(profile.riskScore < 40, true);
});
