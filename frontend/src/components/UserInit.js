import React, { useState, useEffect } from "react";
import useStore from "../store/useStore";
import { initUser, getUserDocuments } from "../utils/api";
import { Mail, LogOut } from "lucide-react";

const UserInit = ({ onInit }) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const { setUserId, setUser, setDocuments } = useStore();

  const handleInitialize = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await initUser({
        email: email || `user_${Date.now()}@local.dev`,
        name: email.split("@")[0] || "User",
      });

      const userId = response.data.userId;
      setUserId(userId);
      setUser({ email, name: email.split("@")[0] });

      // Fetch documents
      const docsResponse = await getUserDocuments(userId);
      setDocuments(docsResponse.data.documents);

      onInit(userId);
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">🎓 Personal RAG</h1>
        <p className="text-gray-600 mb-8">Memory-Augmented Learning Assistant</p>

        <form onSubmit={handleInitialize} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Mail className="w-4 h-4 inline mr-2" />
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">Leave empty for anonymous session</p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium transition"
          >
            {loading ? "Initializing..." : "Start Learning"}
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-gray-200">
          <p className="text-xs text-gray-600">
            🚀 <strong>Features:</strong> Upload documents, ask questions, get personalized responses, track progress
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserInit;
