import React, { useState, useEffect } from "react";
import useStore from "../store/useStore.jsx";
import { updatePreferences, getPreferences } from "../utils/api.js";
import { Settings, CheckCircle } from "lucide-react";

const PreferencesSidebar = () => {
  const { userId, preferences } = useStore();
  const { setPreferences } = useStore();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [localPrefs, setLocalPrefs] = useState(preferences);

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const response = await getPreferences(userId);
        setLocalPrefs(response.data.preferences);
        setPreferences(response.data.preferences);
      } catch (error) {
        console.error("Error loading preferences:", error);
      }
    };

    loadPreferences();
  }, [userId]);

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      await updatePreferences(userId, localPrefs);
      setPreferences(localPrefs);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error("Error saving preferences:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center gap-2 mb-6">
        <Settings className="w-5 h-5 text-blue-500" />
        <h2 className="text-xl font-semibold">🧠 Learning Memory</h2>
      </div>

      <div className="space-y-6">
        {/* Explanation Level */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📝 Explanation Level
          </label>
          <select
            value={localPrefs.explanationLevel}
            onChange={(e) => setLocalPrefs({ ...localPrefs, explanationLevel: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="short">Short (concepts only)</option>
            <option value="medium">Medium (balanced)</option>
            <option value="detailed">Detailed (in-depth)</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">How detailed should answers be?</p>
        </div>

        {/* Difficulty Level */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📊 Knowledge Level
          </label>
          <select
            value={localPrefs.difficultyLevel}
            onChange={(e) => setLocalPrefs({ ...localPrefs, difficultyLevel: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">Your expertise level in this topic</p>
        </div>

        {/* Learning Style */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            🎯 Learning Style
          </label>
          <select
            value={localPrefs.learningStyle}
            onChange={(e) => setLocalPrefs({ ...localPrefs, learningStyle: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="step-by-step">Step-by-step</option>
            <option value="summary">Summary first</option>
            <option value="visual">Visual explanations</option>
            <option value="examples">Real-world examples</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">How do you prefer to learn?</p>
        </div>

        {/* Content Format */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📄 Preferred Format
          </label>
          <select
            value={localPrefs.contentFormat}
            onChange={(e) => setLocalPrefs({ ...localPrefs, contentFormat: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="notes">Notes</option>
            <option value="bullet-points">Bullet Points</option>
            <option value="code">Code Examples</option>
            <option value="diagrams">Diagrams & Flowcharts</option>
            <option value="mixed">Mixed Format</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">What content format do you prefer?</p>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSavePreferences}
        disabled={saving}
        className="w-full mt-6 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 disabled:bg-gray-400 font-medium text-sm transition flex items-center justify-center gap-2"
      >
        {saving ? "Saving..." : <>{saved && <CheckCircle className="w-4 h-4" />} Save Preferences</>}
      </button>

      {saved && (
        <p className="text-sm text-green-600 mt-2 text-center">✓ Preferences saved successfully</p>
      )}
    </div>
  );
};

export default PreferencesSidebar;
