import React, { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";

const PopularServicesChart = ({ data: propData }) => {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [usedFallback, setUsedFallback] = useState(false); // <— TAMBAHAN

  // Color palette for the chart
  const COLORS = [
    "#fc7c4f",
    "#fee2d9",
    "#c9633f",
    "#e36033",
    "#ff9f7a",
    "#cc5028",
    "#ff6b35",
    "#d4551f",
  ];

  useEffect(() => {
    if (propData && Array.isArray(propData)) {
      processProvidedData(propData);
    } else if (isAuthenticated) {
      // Fetch data if not provided
      fetchPopularServices();
    }
  }, [isAuthenticated, propData]);

  const processProvidedData = (servicesData) => {
    try {
      setLoading(true);
      setError(null);
      setUsedFallback(false);

      // Convert to chart data format
      const chartData = (servicesData || []).map((service) => ({
        name: service.name || service.service_name,
        value: parseInt(service.order_count || service.count || 0),
        percentage: 0,
      }));

      // Calculate percentages and handle empty state
      const total = chartData.reduce((sum, item) => sum + item.value, 0);
      chartData.forEach((item) => {
        item.percentage =
          total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
      });

      if (total === 0) {
        // Valid response but no data -> show empty state (not fallback)
        setData([]);
      } else {
        // Only keep items with value > 0
        setData(chartData.filter((d) => d.value > 0));
      }
    } catch (error) {
      console.error("Failed to process provided services data:", error);
      setError(error.message || "fallback");
      setUsedFallback(true);
      // Fallback to dummy data on error
      setData([
        { name: "Deep Clean", value: 45, percentage: "28.1" },
        { name: "Fast Clean", value: 38, percentage: "23.8" },
        { name: "Treatment Suede", value: 32, percentage: "20.0" },
        { name: "Whitening", value: 28, percentage: "17.5" },
        { name: "Repaint Canvas", value: 17, percentage: "10.6" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPopularServices = async () => {
    try {
      setLoading(true);
      setError(null);
      setUsedFallback(false);

      // Get popular services data
      const response = await apiClient.getPopularServicesData(8);

      if (response.status === "success" && response.data) {
        const servicesData = response.data.popular_services || [];

        // Convert to chart data format
        const chartData = servicesData.map((service) => ({
          name: service.name || service.service_name,
          value: parseInt(service.order_count || service.count || 0),
          percentage: 0, // Will be calculated below
        }));

        // Calculate percentages
        const total = chartData.reduce((sum, item) => sum + item.value, 0);
        chartData.forEach((item) => {
          item.percentage =
            total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
        });

        if (total === 0) {
          // Valid response but empty -> show empty state, not fallback
          setData([]);
        } else {
          // Only keep non-zero slices
          setData(chartData.filter((d) => d.value > 0));
        }
      } else {
        throw new Error(
          response.message || "Failed to fetch popular services data"
        );
      }
    } catch (error) {
      console.error("Failed to fetch popular services:", error);
      setError(error.message || "fallback");
      setUsedFallback(true);
      // Fallback to dummy data on error
      setData([
        { name: "Deep Clean", value: 45, percentage: "28.1" },
        { name: "Fast Clean", value: 38, percentage: "23.8" },
        { name: "Treatment Suede", value: 32, percentage: "20.0" },
        { name: "Whitening", value: 28, percentage: "17.5" },
        { name: "Repaint Canvas", value: 17, percentage: "10.6" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const CustomLegend = (props) => {
    const { payload } = props;
    return React.createElement(
      "div",
      {
        className: "flex flex-col space-y-2 ml-4",
      },
      payload.map((entry, index) =>
        React.createElement(
          "div",
          {
            key: index,
            className: "flex items-center justify-between space-x-2 min-w-0",
          },
          [
            React.createElement(
              "div",
              {
                key: "indicator",
                className: "flex items-center space-x-2 min-w-0 flex-1",
              },
              [
                React.createElement("span", {
                  key: "dot",
                  className: "w-2.5 h-2.5 rounded-full",
                  style: { backgroundColor: entry.color },
                }),
                React.createElement(
                  "span",
                  {
                    key: "label",
                    className: "text-gray-700 truncate",
                  },
                  entry.payload.name
                ),
              ]
            ),
            React.createElement(
              "span",
              {
                key: "percentage",
                className: "text-gray-600 text-sm",
              },
              `${entry.payload.percentage}%`
            ),
          ]
        )
      )
    );
  };

  if (loading) {
    return React.createElement(
      "div",
      {
        className: "bg-white rounded-xl shadow-lg p-6",
      },
      [
        React.createElement(
          "div",
          {
            key: "header",
            className: "flex items-center justify-between mb-4",
          },
          [
            React.createElement(
              "h3",
              {
                key: "title",
                className: "text-lg font-semibold text-gray-900",
              },
              "Layanan Populer"
            ),
            React.createElement("div", {
              key: "loading-spinner",
              className:
                "animate-spin rounded-full h-5 w-5 border-b-2 border-primary",
            }),
          ]
        ),
        React.createElement(
          "div",
          {
            key: "loading-content",
            className: "h-64 flex items-center justify-center",
          },
          [
            React.createElement(
              "p",
              {
                key: "loading-text",
                className: "text-gray-500",
              },
              "Memuat data layanan..."
            ),
          ]
        ),
      ]
    );
  }

  if (error && !usedFallback) {
    return React.createElement(
      "div",
      {
        className: "bg-white rounded-xl shadow-lg p-6",
      },
      [
        React.createElement(
          "div",
          {
            key: "header",
            className: "flex items-center justify-between mb-4",
          },
          [
            React.createElement(
              "h3",
              {
                key: "title",
                className: "text-lg font-semibold text-gray-900",
              },
              "Layanan Populer"
            ),
            React.createElement(
              "span",
              {
                key: "error-badge",
                className: "text-xs text-red-600 bg-red-100 px-2 py-1 rounded",
              },
              "Gagal memuat"
            ),
          ]
        ),
        React.createElement(
          "div",
          {
            key: "error-content",
            className: "h-64 flex items-center justify-center",
          },
          [
            React.createElement(
              "p",
              {
                key: "error-text",
                className: "text-gray-500",
              },
              error || "Terjadi kesalahan"
            ),
          ]
        ),
      ]
    );
  }

  if (!data || data.length === 0) {
    return React.createElement(
      "div",
      {
        className: "bg-white rounded-xl shadow-lg p-6",
      },
      [
        React.createElement(
          "div",
          {
            key: "header",
            className: "flex items-center justify-between mb-4",
          },
          [
            React.createElement(
              "h3",
              {
                key: "title",
                className: "text-lg font-semibold text-gray-900",
              },
              "Layanan Populer"
            ),
          ]
        ),
        React.createElement(
          "div",
          {
            key: "empty-state",
            className: "h-64 flex items-center justify-center",
          },
          [
            React.createElement(
              "p",
              {
                key: "empty-text",
                className: "text-gray-500",
              },
              "Belum ada data layanan untuk periode ini."
            ),
          ]
        ),
      ]
    );
  }

  return React.createElement(
    "div",
    {
      className: "bg-white rounded-xl shadow-lg p-6",
    },
    [
      React.createElement(
        "div",
        {
          key: "header",
          className: "flex items-center justify-between mb-4",
        },
        [
          React.createElement(
            "h3",
            {
              key: "title",
              className: "text-lg font-semibold text-gray-900",
            },
            "Layanan Populer"
          ),
          usedFallback &&
            React.createElement(
              "span",
              {
                // <— UBAH: pakai usedFallback
                key: "fallback-badge",
                className:
                  "text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded",
              },
              "Data cadangan"
            ),
        ]
      ),
      React.createElement(
        "div",
        {
          key: "chart-container",
          className: "flex items-center",
        },
        [
          React.createElement(
            "div",
            {
              key: "chart",
              className: "w-1/2 h-64",
            },
            [
              React.createElement(
                ResponsiveContainer,
                {
                  key: "responsive-container",
                  width: "100%",
                  height: "100%",
                },
                [
                  React.createElement(PieChart, { key: "pie-chart" }, [
                    React.createElement(
                      Pie,
                      {
                        key: "pie",
                        data: data,
                        dataKey: "value",
                        nameKey: "name",
                        cx: "50%",
                        cy: "50%",
                        innerRadius: 60,
                        outerRadius: 90,
                        paddingAngle: 2,
                      },
                      data.map((entry, index) =>
                        React.createElement(Cell, {
                          key: `cell-${index}`,
                          fill: COLORS[index % COLORS.length],
                        })
                      )
                    ),
                    React.createElement(Tooltip, {
                      key: "tooltip",
                      formatter: (value, name, props) => {
                        const d = props?.payload;
                        return [`${value}`, `${name} (${d?.percentage || 0}%)`];
                      },
                    }),
                  ]),
                ]
              ),
            ]
          ),
          React.createElement(CustomLegend, {
            key: "legend",
            payload: data.map((item, index) => ({
              value: item.name,
              type: "rect",
              color: COLORS[index % COLORS.length],
              payload: item,
            })),
          }),
        ]
      ),
    ]
  );
};

export default PopularServicesChart;
