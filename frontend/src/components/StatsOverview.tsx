import { UsageStats } from '../types';

interface StatsOverviewProps {
  stats: UsageStats;
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <StatCard
        title="Objects"
        value={stats.totalObjects}
        description="Total objects in workspace"
        color="blue"
      />
      <StatCard
        title="Lists"
        value={stats.totalLists}
        description="Total lists across all objects"
        color="green"
      />
      <StatCard
        title="Attributes"
        value={stats.totalAttributes}
        description="Total attributes configured"
        color="purple"
      />
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  description: string;
  color: 'blue' | 'green' | 'purple';
}

function StatCard({ title, value, description, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-green-50 text-green-700 border-green-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  };

  return (
    <div className={`p-6 rounded-lg border-2 ${colorClasses[color]}`}>
      <h3 className="text-sm font-medium opacity-80 mb-1">{title}</h3>
      <p className="text-4xl font-bold mb-1">{value}</p>
      <p className="text-sm opacity-70">{description}</p>
    </div>
  );
}
