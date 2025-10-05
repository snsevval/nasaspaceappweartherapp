import React from 'react';

function ActivitySelector({ selectedActivity, setSelectedActivity }) {
  const activities = [
    { id: 'camping', icon: '⛺', name: 'Camping', color: 'from-green-500 to-emerald-600' },
    { id: 'hiking', icon: '🥾', name: 'Hiking', color: 'from-orange-500 to-amber-600' },
    { id: 'beach', icon: '🏖️', name: 'Beach', color: 'from-blue-500 to-cyan-600' },
    { id: 'fishing', icon: '🎣', name: 'Fishing', color: 'from-purple-500 to-violet-600' },
  ];

  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold mb-4">Select Your Activity</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {activities.map((activity) => (
          <button
            key={activity.id}
            onClick={() => setSelectedActivity(activity.id)}
            className={`p-6 rounded-xl backdrop-blur-xl transition-all transform hover:scale-105 ${
              selectedActivity === activity.id
                ? `bg-gradient-to-br ${activity.color} shadow-lg`
                : 'bg-white/5 border border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="text-4xl mb-2">{activity.icon}</div>
            <div className="font-semibold">{activity.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default ActivitySelector;