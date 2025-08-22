import React, { useState, useEffect } from "react";
import apiClient from "../utils/apiClient.js";
import MetricCard from "../components/MetricCard";
import TrendChart from "../components/TrendChart";
import PopularServicesChart from "../components/PopularServicesChart";
import UserTable from "../components/UserTable";

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    summary: null,
    recentTransactions: [],
    trendData: null,
    popularServices: null,
    topCustomers: null,
    loading: true,
    error: null,
    refreshing: false,
  });
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch dashboard data from API
  useEffect(() => {
    fetchDashboardData();
  }, [refreshKey]);

  const fetchDashboardData = async () => {
    try {
      setDashboardData((prev) => ({ ...prev, loading: true, error: null }));

      // Fetch multiple data sources in parallel
      const [
        summaryResponse,
        transactionsResponse,
        trendResponse,
        popularServicesResponse,
      ] = await Promise.all([
        apiClient.getDashboardSummary(),
        apiClient.getRecentTransactions(1, 5),
        apiClient.getTrendData(7),
        apiClient.getPopularServicesData(8),
      ]);

      if (summaryResponse.status === "success" && summaryResponse.data) {
        setDashboardData({
          summary: summaryResponse.data.summary,
          recentTransactions:
            transactionsResponse.status === "success"
              ? transactionsResponse.data.transactions || []
              : [],
          trendData:
            trendResponse.status === "success"
              ? trendResponse.data.trend || []
              : [],
          popularServices:
            popularServicesResponse.status === "success"
              ? popularServicesResponse.data.popular_services || []
              : [],
          loading: false,
          error: null,
          refreshing: false,
        });
      }
    } catch (error) {
      setDashboardData((prev) => ({
        ...prev,
        loading: false,
        error: error.message || "Failed to load dashboard data",
        refreshing: false,
      }));
    } finally {
      setDashboardData((prev) => ({
        ...prev,
        loading: false,
        refreshing: false,
      }));
    }
  };

  const handleRefresh = async () => {
    setDashboardData((prev) => ({ ...prev, refreshing: true }));
    setRefreshKey((prev) => prev + 1);
  };

  // Format currency for Indonesian Rupiah
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }; // Generate metrics data from API response
  const getMetricsData = () => {
    if (!dashboardData.summary) {
      return [
        { title: "Total Pesanan", value: "..." },
        { title: "Pesanan Dibatalkan (Total)", value: "..." },
        { title: "Pendapatan Hari ini", value: "..." },
        { title: "Pendapatan Mingguan", value: "..." },
      ];
    }

    const { summary } = dashboardData;

    return [
      {
        title: "Total Pesanan",
        value: summary.total_orders.toString(),
      },
      {
        title: "Pesanan Dibatalkan (Total)",
        value: summary.cancelled_orders.toString(),
      },
      {
        title: "Pendapatan Hari ini",
        value: formatCurrency(summary.today_revenue),
      },
      {
        title: "Pendapatan Mingguan",
        value: formatCurrency(summary.weekly_revenue),
      },
    ];
  };
  const metricsData = getMetricsData();

  return React.createElement(
    "div",
    { className: "space-y-6" },
    // Header with refresh button
    React.createElement(
      "div",
      { className: "flex items-center justify-between" },
      React.createElement("div", null)
    ),

    // Loading State
    dashboardData.loading &&
      React.createElement(
        "div",
        {
          className: "flex items-center justify-center py-12",
        },
        React.createElement(
          "div",
          { className: "text-center" },
          React.createElement("div", {
            className:
              "animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4",
          }),
          React.createElement(
            "p",
            { className: "text-gray-600" },
            "Memuat data dashboard..."
          )
        )
      ),

    // Error State
    dashboardData.error &&
      React.createElement(
        "div",
        {
          className: "bg-red-50 border border-red-200 rounded-md p-4 mb-6",
        },
        React.createElement(
          "div",
          { className: "flex" },
          React.createElement(
            "div",
            { className: "flex-shrink-0" },
            React.createElement(
              "svg",
              {
                className: "h-5 w-5 text-red-400",
                viewBox: "0 0 20 20",
                fill: "currentColor",
              },
              React.createElement("path", {
                fillRule: "evenodd",
                d: "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z",
                clipRule: "evenodd",
              })
            )
          ),
          React.createElement(
            "div",
            { className: "ml-3" },
            React.createElement(
              "h3",
              { className: "text-sm font-medium text-red-800" },
              "Error Memuat Data"
            ),
            React.createElement(
              "div",
              { className: "mt-2 text-sm text-red-700" },
              React.createElement("p", null, dashboardData.error)
            ),
            React.createElement(
              "div",
              { className: "mt-3" },
              React.createElement(
                "button",
                {
                  onClick: fetchDashboardData,
                  className:
                    "bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded text-sm font-medium transition-colors",
                },
                "Coba Lagi"
              )
            )
          )
        )
      ), // Main Content (only show when not loading)
    !dashboardData.loading &&
      React.createElement(
        React.Fragment,
        null, // Metrics Section
        React.createElement(
          "div",
          { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" },
          metricsData.map((metric, index) =>
            React.createElement(MetricCard, {
              key: `metric-${index}`,
              title: metric.title,
              value: metric.value,
              subtitle: metric.subtitle,
              trend: metric.trend,
            })
          )
        ), // Charts Section
        React.createElement(
          "div",
          { className: "grid grid-cols-1 lg:grid-cols-2 gap-6" },
          React.createElement(TrendChart, {
            key: `trend-${refreshKey}`,
            data: dashboardData.trendData,
          }),
          React.createElement(PopularServicesChart, {
            key: `services-${refreshKey}`,
            data: dashboardData.popularServices,
          })
        ), // Top Customers Section
        React.createElement(UserTable, {
          key: `customers-${refreshKey}`,
        })
      )
  );
};

export default Dashboard;
