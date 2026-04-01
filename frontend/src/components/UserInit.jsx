import React, { useState, useEffect } from "react";
import useStore from "../store/useStore.jsx";
import { initUser, getUserDocuments } from "../utils/api.js";
import { Mail, LogOut } from "lucide-react";

const UserInit = ({ onInit }) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { setUserId, setUser, setDocuments } = useStore();

  const handleInitialize = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      console.log("Initializing user with email:", email);
      
      const response = await initUser({
        email: email || `user_${Date.now()}@local.dev`,
        name: (email && email.split("@")[0]) || "User",
      });

      console.log("Init response:", response);

      const userId = response.data.userId;
      if (!userId) {
        throw new Error("No userId received from server");
      }

      setUserId(userId);
      setUser({ 
        email: response.data.email || email, 
        name: response.data.name || (email && email.split("@")[0]) || "User" 
      });

      // Fetch documents
      try {
        const docsResponse = await getUserDocuments(userId);
        setDocuments(docsResponse.data.documents || []);
      } catch (docsError) {
        console.warn("Error fetching documents:", docsError);
        setDocuments([]);
      }

      onInit(userId);
    } catch (error) {
      console.error("Error during initialization:", error);
      const errorMessage = error.response?.data?.error || error.response?.data?.details || error.message;
      setError(`Error: ${errorMessage}`);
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
          {error && (
            <div className="p-3 bg-red-100 text-red-700 rounded text-sm border border-red-300">
              {error}
            </div>
          )}
          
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
              disabled={loading}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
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
