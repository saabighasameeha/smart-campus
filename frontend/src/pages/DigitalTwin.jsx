import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer } from 'recharts';

export default function DigitalTwin() {
  const { user } = useAuth();
  const [twin, setTwin] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await api.get(`/digital-twin/${user._id}`);
        setTwin(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load digital twin');
      }
    })();
  }, [user]);

  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!twin) return <div className="p-6 text-gray-500">Building your digital twin...</div>;

  const radarData = [
    { metric: 'Performance', value: twin.scores.performanceScore },
    { metric: 'Discipline', value: twin.scores.disciplineScore },
    { metric: 'Skill', value: twin.scores.skillScore },
    { metric: 'Placement', value: twin.scores.placementReadiness },
    { metric: 'Safety (100-Risk)', value: 100 - twin.scores.riskScore },
  ];

  const riskColor = { high: 'text-red-500', medium: 'text-yellow-500', low: 'text-green-500' };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
        🧬 Student Digital Twin — {twin.student.name}
      </h1>
      <p className="text-sm text-gray-500">
        {twin.student.rollNumber} · {twin.student.department} · Year {twin.student.year} · Section {twin.student.section}
      </p>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Composite Scores</h2>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="metric" fontSize={11} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} />
              <Radar dataKey="value" stroke="#3b6bf5" fill="#3b6bf5" fillOpacity={0.4} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-4">
          <div className="card flex justify-between items-center">
            <span className="stat-label">Overall Performance Score</span>
            <span className="stat-value">{twin.scores.performanceScore}</span>
          </div>
          <div className="card flex justify-between items-center">
            <span className="stat-label">Discipline Score</span>
            <span className="stat-value">{twin.scores.disciplineScore}</span>
          </div>
          <div className="card flex justify-between items-center">
            <span className="stat-label">Placement Readiness</span>
            <span className="stat-value">{twin.scores.placementReadiness}</span>
          </div>
          <div className="card flex justify-between items-center">
            <span className="stat-label">Dropout Risk</span>
            <span className={`stat-value ${riskColor[twin.dropoutRisk]}`}>{twin.dropoutRisk.toUpperCase()}</span>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="card">
          <p className="stat-label">Attendance</p>
          <p className="stat-value">{twin.attendance.percentage}%</p>
          <p className="text-xs text-gray-500 mt-1">{twin.attendance.prediction.message}</p>
        </div>
        <div className="card">
          <p className="stat-label">Assignment Completion</p>
          <p className="stat-value">{twin.assignments.score}%</p>
          <p className="text-xs text-gray-500 mt-1">Risk level: {twin.assignments.risk}</p>
        </div>
        <div className="card">
          <p className="stat-label">Internal Marks</p>
          <p className="stat-value">{twin.internalMarksPercentage}%</p>
        </div>
        <div className="card">
          <p className="stat-label">Fine Records</p>
          <p className="stat-value">{twin.fines.count}</p>
          {twin.fines.repeatOffender && <p className="text-xs text-red-500 mt-1">⚠️ Repeat offender flag</p>}
        </div>
        <div className="card">
          <p className="stat-label">Leaves</p>
          <p className="stat-value">
            {twin.leaves.approved}/{twin.leaves.total}
          </p>
          <p className="text-xs text-gray-500 mt-1">approved / total</p>
        </div>
      </div>
    </div>
  );
}
