import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import apiClient from '../utils/apiClient.js';
import { useAuth } from '../utils/authContext.js';

const TrendChart = ({ data: propData }) => {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (propData && Array.isArray(propData)) {
      // Use data passed from parent component
      processProvidedData(propData);
    } else if (isAuthenticated) {
      // Fetch data if not provided
      fetchTrendData();
    }
  }, [isAuthenticated, propData]);  const processProvidedData = (trendData) => {
    try {
      setLoading(true);
      setError(null);

      // Day names in Indonesian
      const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
      
      const chartData = trendData.map(item => {
        const date = new Date(item.date);
        const label = dayNames[date.getDay()];
        
        return {
          day: label,
          fullDate: item.date,
          revenue: parseFloat(item.revenue || 0),
          orders: parseInt(item.order_count || 0)
        };
      });
      
      
      setData(chartData);
    } catch (error) {;
      setError(error.message);
      generateDummyData();
    } finally {
      setLoading(false);
    }
  };  const fetchTrendData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get trend data for 7 days
      const response = await apiClient.getTrendData(7);
      
      if (response.status === 'success' && response.data) {
        // Process the data to create trend chart format
        const trendData = response.data.trend || [];
        
        // Day names in Indonesian
        const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        
        const chartData = trendData.map(item => {
          const date = new Date(item.date);
          const label = dayNames[date.getDay()];
          
          return {
            day: label,
            fullDate: item.date,
            revenue: parseFloat(item.revenue || 0),
            orders: parseInt(item.order_count || 0)
          };
        });
        
        setData(chartData);
      } else {
        throw new Error(response.message || 'Failed to fetch trend data');
      }
    } catch (error) {
      setError(error.message);
      // Fallback to dummy data on error
      generateDummyData();
    } finally {
      setLoading(false);
    }
  };
  const generateDummyData = () => {
    const dummyData = [];
    const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    
    for (let i = 0; i < 7; i++) {
      const revenue = Math.floor(Math.random() * 500000) + 200000;
      const orders = Math.floor(Math.random() * 20) + 5;
      
      dummyData.push({
        day: dayNames[i],
        revenue: revenue,
        orders: orders
      });
    }
    
    setData(dummyData);
  };
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return React.createElement('div', {
        className: "bg-white p-3 border border-gray-200 rounded-lg shadow-lg"
      }, [
        React.createElement('p', {
          key: 'label',
          className: "font-medium text-gray-900 mb-2"
        }, `${label}${data.fullDate ? ` (${new Date(data.fullDate).toLocaleDateString('id-ID')})` : ''}`),
        React.createElement('p', {
          key: 'revenue',
          className: "text-primary text-sm"
        }, `Pendapatan: ${formatCurrency(data.revenue)}`),
        React.createElement('p', {
          key: 'orders',
          className: "text-gray-600 text-sm"
        }, `Pesanan: ${data.orders}`)
      ]);
    }
    return null;
  };

  if (loading) {
    return React.createElement('div', {
      className: "bg-white rounded-xl shadow-lg p-6"
    }, [
      React.createElement('div', {
        key: 'header',
        className: "flex items-center justify-between mb-4"
      }, [
        React.createElement('h3', {
          key: 'title',
          className: "text-lg font-semibold text-gray-900"
        }, "Tren Pendapatan"),
        React.createElement('div', {
          key: 'loading-spinner',
          className: "animate-spin rounded-full h-5 w-5 border-b-2 border-primary"
        })
      ]),
      React.createElement('div', {
        key: 'loading-content',
        className: "h-64 flex items-center justify-center"
      }, [
        React.createElement('p', {
          key: 'loading-text',
          className: "text-gray-500"
        }, "Memuat data...")
      ])
    ]);
  }

  if (error && data.length === 0) {
    return React.createElement('div', {
      className: "bg-white rounded-xl shadow-lg p-6"
    }, [
      React.createElement('h3', {
        key: 'title',
        className: "text-lg font-semibold text-gray-900 mb-4"
      }, "Tren Pendapatan"),
      React.createElement('div', {
        key: 'error',
        className: "h-64 flex items-center justify-center text-red-500"
      }, [
        React.createElement('div', {
          key: 'error-content',
          className: "text-center"
        }, [
          React.createElement('p', {
            key: 'error-text',
            className: "mb-2"
          }, "Gagal memuat data tren"),
          React.createElement('button', {
            key: 'retry-btn',
            className: "text-primary hover:text-primary-dark underline",
            onClick: fetchTrendData
          }, "Coba Lagi")
        ])
      ])
    ]);
  }
  return React.createElement('div', {
    className: "bg-white rounded-xl shadow-lg p-6"
  }, [
    React.createElement('div', {
      key: 'header',
      className: "flex items-center justify-between mb-4"
    }, [
      React.createElement('h3', {
        key: 'title',
        className: "text-lg font-semibold text-gray-900"
      }, "Tren Pendapatan (7 Hari)"),
      error && React.createElement('span', {
        key: 'error-badge',
        className: "text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded"
      }, "Data cadangan")
    ]),
    React.createElement('div', {
      key: 'chart',
      className: "h-64"
    }, [
      React.createElement(ResponsiveContainer, {
        key: 'container',
        width: "100%",
        height: "100%"
      }, [
        React.createElement(AreaChart, {
          key: 'area-chart',
          data: data,
          margin: { top: 5, right: 30, left: 20, bottom: 5 }
        }, [
          React.createElement('defs', {
            key: 'defs'
          }, [
            React.createElement('linearGradient', {
              key: 'gradient',
              id: "colorGradient",
              x1: "0",
              y1: "0", 
              x2: "0",
              y2: "1"
            }, [
              React.createElement('stop', {
                key: 'stop1',
                offset: "5%",
                stopColor: "#fc7c4f",
                stopOpacity: 0.3
              }),
              React.createElement('stop', {
                key: 'stop2', 
                offset: "95%",
                stopColor: "#fc7c4f",
                stopOpacity: 0.1
              })
            ])
          ]),
          React.createElement(XAxis, {
            key: 'x-axis',
            dataKey: "day",
            axisLine: false,
            tickLine: false,
            tick: { fontSize: 12, fill: '#6B7280' }
          }),
          React.createElement(YAxis, {
            key: 'y-axis',
            axisLine: false,
            tickLine: false,
            tick: { fontSize: 12, fill: '#6B7280' },
            tickFormatter: (value) => {
              if (value >= 1000000) {
                return `${(value / 1000000).toFixed(1)}M`;
              } else if (value >= 1000) {
                return `${(value / 1000).toFixed(0)}K`;
              }
              return value.toString();
            }
          }),
          React.createElement(Tooltip, {
            key: 'tooltip',
            content: CustomTooltip
          }),
          React.createElement(Area, {
            key: 'area',
            type: "monotone",
            dataKey: "revenue",
            stroke: "#fc7c4f",
            strokeWidth: 3,
            fill: "url(#colorGradient)"
          })
        ])
      ])
    ])
  ]);
};

export default TrendChart;
