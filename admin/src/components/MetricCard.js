import React from 'react';

const MetricCard = ({ title, value, subtitle, trend, icon, loading }) => {
  if (loading) {
    return React.createElement('div', {
      className: "bg-white rounded-lg shadow-md p-6"
    }, [
      React.createElement('div', {
        key: 'loading',
        className: "animate-pulse"
      }, [
        React.createElement('div', {
          key: 'title-skeleton',
          className: "h-4 bg-gray-200 rounded mb-2 w-1/2"
        }),
        React.createElement('div', {
          key: 'value-skeleton',
          className: "h-8 bg-gray-200 rounded mb-2"
        }),
        React.createElement('div', {
          key: 'subtitle-skeleton',
          className: "h-3 bg-gray-200 rounded w-1/3"
        })
      ])
    ]);
  }

  return React.createElement('div', {
    className: "bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200"
  }, [
    React.createElement('div', {
      key: 'content',
      className: "flex items-center justify-between"
    }, [
      React.createElement('div', {
        key: 'main-content',
        className: "flex-1"
      }, [
        React.createElement('div', {
          key: 'header',
          className: "flex items-center space-x-2 mb-1"
        }, [
          icon && React.createElement('div', {
            key: 'icon',
            className: "text-primary text-lg"
          }, icon),
          React.createElement('p', {
            key: 'title',
            className: "text-sm font-medium text-gray-600"
          }, title)
        ]),
        React.createElement('p', {
          key: 'value',
          className: "text-3xl font-bold text-gray-900"
        }, typeof value === 'number' && title.toLowerCase().includes('revenue') ? 
          new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
          }).format(value) : value),
        subtitle && React.createElement('p', {
          key: 'subtitle',
          className: "text-xs text-gray-500 mt-1"
        }, subtitle)
      ]),
      trend && React.createElement('div', {
        key: 'trend',
        className: `text-xs px-2 py-1 rounded-full font-medium ${
          trend.type === 'positive' 
            ? 'bg-green-100 text-green-800' 
            : trend.type === 'negative'
            ? 'bg-red-100 text-red-800'
            : 'bg-gray-100 text-gray-800'
        }`
      }, trend.value)
    ])
  ]);
};

export default MetricCard;
