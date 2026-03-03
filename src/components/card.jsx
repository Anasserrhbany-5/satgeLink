import React from 'react';

const Card = ({ children, className = '', hover = true, onClick }) => {
  return (
    <div
      className={`bg-white rounded-xl shadow-sm border p-6 ${
        hover ? 'hover:shadow-md transition-shadow duration-200' : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export const StatCard = ({ title, value, icon, color = 'blue', change, changeType }) => {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <Card>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm text-gray-500 mb-2">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
          {change && (
            <p className={`text-sm mt-2 ${changeType === 'increase' ? 'text-green-600' : 'text-red-600'}`}>
              {changeType === 'increase' ? '↑' : '↓'} {change}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
};

export const OfferCard = ({ offer, onApply }) => {
  return (
    <Card hover={true}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-lg mb-1">{offer.title}</h3>
          <p className="text-gray-600">{offer.company} • {offer.location}</p>
        </div>
        <div className="text-sm text-gray-500">
          {offer.duration} mois
        </div>
      </div>
      
      <p className="text-gray-700 mb-4 line-clamp-2">
        {offer.description}
      </p>
      
      <div className="flex flex-wrap gap-2 mb-4">
        {offer.skills.map((skill, index) => (
          <span
            key={index}
            className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full"
          >
            {skill}
          </span>
        ))}
      </div>
      
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-500">
          {offer.posted}
        </span>
        <button
          onClick={() => onApply(offer.id)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          Postuler
        </button>
      </div>
    </Card>
  );
};

export default Card;