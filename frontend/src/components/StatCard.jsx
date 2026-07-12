import React from 'react';

export default function StatCard({ icon, label, value, accent = 'text-primary-600' }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`text-3xl ${accent}`}>{icon}</div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
