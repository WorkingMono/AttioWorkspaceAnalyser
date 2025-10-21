import { useState } from 'react';
import { CleanupRecommendation } from '../types';

interface RecommendationsListProps {
  recommendations: CleanupRecommendation[];
}

export function RecommendationsList({ recommendations }: RecommendationsListProps) {
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'object' | 'list' | 'attribute'>('all');

  const filteredRecommendations = recommendations.filter((rec) => {
    if (filter !== 'all' && rec.severity !== filter) return false;
    if (typeFilter !== 'all' && rec.type !== typeFilter) return false;
    return true;
  });

  const severityCounts = {
    high: recommendations.filter((r) => r.severity === 'high').length,
    medium: recommendations.filter((r) => r.severity === 'medium').length,
    low: recommendations.filter((r) => r.severity === 'low').length,
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Cleanup Recommendations ({recommendations.length})
        </h2>

        <div className="flex flex-wrap gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Severity
            </label>
            <div className="flex gap-2">
              <FilterButton
                active={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                All
              </FilterButton>
              <FilterButton
                active={filter === 'high'}
                onClick={() => setFilter('high')}
                badge={severityCounts.high}
                color="red"
              >
                High
              </FilterButton>
              <FilterButton
                active={filter === 'medium'}
                onClick={() => setFilter('medium')}
                badge={severityCounts.medium}
                color="yellow"
              >
                Medium
              </FilterButton>
              <FilterButton
                active={filter === 'low'}
                onClick={() => setFilter('low')}
                badge={severityCounts.low}
                color="gray"
              >
                Low
              </FilterButton>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type
            </label>
            <div className="flex gap-2">
              <FilterButton
                active={typeFilter === 'all'}
                onClick={() => setTypeFilter('all')}
              >
                All
              </FilterButton>
              <FilterButton
                active={typeFilter === 'object'}
                onClick={() => setTypeFilter('object')}
              >
                Objects
              </FilterButton>
              <FilterButton
                active={typeFilter === 'list'}
                onClick={() => setTypeFilter('list')}
              >
                Lists
              </FilterButton>
              <FilterButton
                active={typeFilter === 'attribute'}
                onClick={() => setTypeFilter('attribute')}
              >
                Attributes
              </FilterButton>
            </div>
          </div>
        </div>
      </div>

      {filteredRecommendations.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-500">No recommendations match your filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecommendations.map((rec, index) => (
            <RecommendationCard key={index} recommendation={rec} />
          ))}
        </div>
      )}
    </div>
  );
}

interface FilterButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  badge?: number;
  color?: 'red' | 'yellow' | 'gray';
}

function FilterButton({ active, onClick, children, badge, color }: FilterButtonProps) {
  const badgeColors = {
    red: 'bg-red-100 text-red-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    gray: 'bg-gray-100 text-gray-800',
  };

  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-medium transition ${
        active
          ? 'bg-attio-purple text-white'
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      {children}
      {badge !== undefined && badge > 0 && (
        <span
          className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
            active ? 'bg-white bg-opacity-20' : badgeColors[color || 'gray']
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

interface RecommendationCardProps {
  recommendation: CleanupRecommendation;
}

function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const [expanded, setExpanded] = useState(false);

  const severityColors = {
    high: 'border-red-300 bg-red-50',
    medium: 'border-yellow-300 bg-yellow-50',
    low: 'border-gray-300 bg-gray-50',
  };

  const severityBadges = {
    high: 'bg-red-100 text-red-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-gray-100 text-gray-800',
  };

  const typeIcons = {
    object: '📦',
    list: '📋',
    attribute: '🏷️',
  };

  return (
    <div className={`border-2 rounded-lg p-6 ${severityColors[recommendation.severity]}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">{typeIcons[recommendation.type]}</span>
            <h3 className="text-lg font-semibold text-gray-900">
              {recommendation.title}
            </h3>
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${
                severityBadges[recommendation.severity]
              }`}
            >
              {recommendation.severity.toUpperCase()}
            </span>
          </div>
          <p className="text-gray-700 mb-2">{recommendation.description}</p>
          <p className="text-sm text-gray-600 italic">{recommendation.reason}</p>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-gray-300">
          <div className="mb-4">
            <h4 className="font-semibold text-gray-900 mb-2">Action Steps:</h4>
            <ol className="list-decimal list-inside space-y-1">
              {recommendation.actionSteps.map((step, index) => (
                <li key={index} className="text-gray-700">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="p-3 bg-white bg-opacity-60 rounded">
            <h4 className="font-semibold text-gray-900 mb-1">Potential Impact:</h4>
            <p className="text-gray-700">{recommendation.potentialImpact}</p>
          </div>
        </div>
      )}

      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-4 text-attio-purple hover:text-attio-purple-dark font-medium text-sm"
      >
        {expanded ? '▲ Hide Details' : '▼ Show Action Steps'}
      </button>
    </div>
  );
}
