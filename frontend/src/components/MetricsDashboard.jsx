import React, { useState, useEffect } from "react";
import useStore from "../store/useStore.jsx";
import { getMetricsDashboard } from "../utils/api.js";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Award, BookOpen } from "lucide-react";

const MetricsDashboard = () => {
  const { userId } = useStore();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const response = await getMetricsDashboard(userId);
        setMetrics(response.data.dashboard);
      } catch (error) {
        console.error("Error loading metrics:", error);
      } finally {
        setLoading(false);
      }
    };

    loadMetrics();
  }, [userId]);

  if (loading) {
    return <div className="text-center py-8">Loading metrics...</div>;
  }

  if (!metrics) {
    return <div className="text-center py-8 text-gray-500">No metrics available yet</div>;
  }

  const { retrievalAccuracy, progressRate, engagement, responseQuality } = metrics;

  const mockChartData = [
    { name: "Week 1", accuracy: 65, progress: 40 },
    { name: "Week 2", accuracy: 72, progress: 55 },
    { name: "Week 3", accuracy: 78, progress: 70 },
    { name: "Week 4", accuracy: 85, progress: 82 },
  ];

  const engagementData = [
    { name: "Interactions", value: engagement?.totalInteractions || 0, color: "#3b82f6" },
    { name: "Topics", value: engagement?.topicsCovered || 0, color: "#10b981" },
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold mb-6">📊 Learning Analytics</h2>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Retrieval Accuracy</p>
              <p className="text-3xl font-bold text-blue-600">{retrievalAccuracy}%</p>
            </div>
            <Award className="w-12 h-12 text-blue-300" />
          </div>
          <p className="text-xs text-gray-600 mt-3">Quality of retrieved information</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Progress Rate</p>
              <p className="text-3xl font-bold text-green-600">{progressRate.toFixed(2)}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-green-300" />
          </div>
          <p className="text-xs text-gray-600 mt-3">Learning progress per session</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Interactions</p>
              <p className="text-3xl font-bold text-purple-600">{engagement?.totalInteractions || 0}</p>
            </div>
            <BookOpen className="w-12 h-12 text-purple-300" />
          </div>
          <p className="text-xs text-gray-600 mt-3">Queries answered</p>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">BLEU-2</p>
              <p className="text-3xl font-bold text-amber-600">{responseQuality?.bleu2 ?? 0}%</p>
            </div>
            <Award className="w-12 h-12 text-amber-300" />
          </div>
          <p className="text-xs text-gray-600 mt-3">N-gram overlap with retrieved context</p>
        </div>
      </div>

      {/* Quality Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="border border-gray-200 rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">BLEU-1</p>
          <p className="text-2xl font-bold text-blue-700">{responseQuality?.bleu1 ?? 0}%</p>
        </div>
        <div className="border border-gray-200 rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">BLEU-2</p>
          <p className="text-2xl font-bold text-indigo-700">{responseQuality?.bleu2 ?? 0}%</p>
        </div>
        <div className="border border-gray-200 rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">ROUGE-L</p>
          <p className="text-2xl font-bold text-emerald-700">{responseQuality?.rougeL ?? 0}%</p>
        </div>
        <div className="border border-gray-200 rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">Grounding Coverage</p>
          <p className="text-2xl font-bold text-purple-700">{responseQuality?.groundingCoverage ?? 0}%</p>
          <p className="text-xs text-gray-500 mt-1">Samples: {responseQuality?.sampleSize ?? 0}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart - Accuracy & Progress Trend */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-700 mb-4">Accuracy & Progress Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={mockChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="accuracy"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Retrieval Accuracy %"
              />
              <Line
                type="monotone"
                dataKey="progress"
                stroke="#10b981"
                strokeWidth={2}
                name="Learning Progress %"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Engagement Distribution */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-700 mb-4">Learning Engagement</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium">Topics Covered</span>
                <span className="text-sm font-bold text-blue-600">{engagement?.topicsCovered || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{ width: `${((engagement?.topicsCovered || 0) / 10) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium">Avg Per Topic</span>
                <span className="text-sm font-bold text-green-600">
                  {engagement?.avgInteractionsPerTopic || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${((engagement?.avgInteractionsPerTopic || 0) / 20) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Section */}
      <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-2">📈 Learning Summary</h3>
        <p className="text-sm text-blue-800">
          You've made excellent progress! Your retrieval accuracy is {retrievalAccuracy}%, and you're covering a diverse range of topics. Keep up the momentum!
        </p>
        <p className="text-sm text-blue-800 mt-2">
          Quality snapshot: BLEU-2 {responseQuality?.bleu2 ?? 0}%, ROUGE-L {responseQuality?.rougeL ?? 0}%, grounding coverage {responseQuality?.groundingCoverage ?? 0}%.
        </p>
      </div>
    </div>
  );
};

export default MetricsDashboard;
