import React, { useState } from "react";
import useStore from "../store/useStore.jsx";
import UserInit from "../components/UserInit.jsx";
import ChatInterface from "../components/ChatInterface.jsx";
import DocumentUpload from "../components/DocumentUpload.jsx";
import PreferencesSidebar from "../components/PreferencesSidebar.jsx";
import MetricsDashboard from "../components/MetricsDashboard.jsx";
import { Menu, X, Home, BarChart3, Settings } from "lucide-react";

const Dashboard = () => {
  const { userId } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("chat");

  if (!userId) {
    return <UserInit onInit={() => setActiveTab("chat")} />;
  }

  return (
    <div className="h-screen flex bg-gray-100">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-80" : "w-20"
        } bg-white shadow-lg transition-all duration-300 flex flex-col overflow-hidden`}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          {sidebarOpen && <h1 className="text-xl font-bold text-blue-600">📚 RAG AI</h1>}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab("documents")}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              activeTab === "documents"
                ? "bg-blue-100 text-blue-700"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            <Home className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Documents</span>}
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              activeTab === "chat"
                ? "bg-blue-100 text-blue-700"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            <Settings className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Chat</span>}
          </button>

          <button
            onClick={() => setActiveTab("metrics")}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              activeTab === "metrics"
                ? "bg-blue-100 text-blue-700"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            <BarChart3 className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Analytics</span>}
          </button>
        </nav>

        {/* Sidebar Footer */}
        {sidebarOpen && (
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="text-xs text-gray-600">
              <p className="font-semibold mb-1">Memory State</p>
              <p>Active Learning Mode</p>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
          <h2 className="text-2xl font-bold text-gray-900">
            {activeTab === "documents" && "📚 Study Materials"}
            {activeTab === "chat" && "💬 Learning Assistant"}
            {activeTab === "metrics" && "📊 Progress Analytics"}
          </h2>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 min-h-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            {/* Main Content */}
            <div className="lg:col-span-2 min-h-0 flex flex-col">
              {activeTab === "documents" && (
                <div className="space-y-6">
                  <DocumentUpload />
                </div>
              )}

              {activeTab === "chat" && (
                <div className="bg-white rounded-lg shadow h-full min-h-[70vh] min-w-0 overflow-hidden border border-slate-200">
                  <ChatInterface />
                </div>
              )}

              {activeTab === "metrics" && (
                <MetricsDashboard />
              )}
            </div>

            {/* Sidebar Content */}
            <div className="lg:col-span-1 min-h-0 overflow-auto">
              <PreferencesSidebar />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
