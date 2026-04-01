import React, { useState } from "react";
import useStore from "../store/useStore";
import { uploadDocument, getUserDocuments, deleteDocument } from "../utils/api";
import { Upload, Trash2, FileText, Loader } from "lucide-react";

const DocumentUpload = () => {
  const { userId, documents, uploading } = useStore();
  const { setUploading, setDocuments } = useStore();
  const [error, setError] = useState(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type and size
    const allowedTypes = ["application/pdf", "text/plain", "text/markdown"];
    if (!allowedTypes.includes(file.type)) {
      setError("Only PDF, TXT, and MD files are supported");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError("File size must be less than 50MB");
      return;
    }

    setError(null);
    setUploading(true);

    try {
      await uploadDocument(userId, file);

      // Refresh documents list
      const response = await getUserDocuments(userId);
      setDocuments(response.data.documents);
    } catch (err) {
      setError(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm("Are you sure you want to delete this document?")) return;

    try {
      await deleteDocument(userId, documentId);
      const response = await getUserDocuments(userId);
      setDocuments(response.data.documents);
    } catch (err) {
      setError(`Delete failed: ${err.message}`);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4">📚 Study Materials</h2>

      {/* Upload Area */}
      <div className="mb-6 p-6 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition">
        <label className="flex flex-col items-center cursor-pointer">
          <Upload className="w-8 h-8 text-gray-400 mb-2" />
          <span className="text-sm font-medium text-gray-700">
            {uploading ? "Uploading..." : "Click or drag to upload"}
          </span>
          <span className="text-xs text-gray-500 mt-1">PDF, TXT, or Markdown</span>
          <input
            type="file"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
            accept=".pdf,.txt,.md"
          />
        </label>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded text-sm">{error}</div>}

      {/* Documents List */}
      {documents.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium text-gray-700 mb-3">Uploaded Documents ({documents.length})</h3>
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <div className="flex items-center gap-3 flex-1">
                <FileText className="w-5 h-5 text-blue-500" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-gray-900 truncate">{doc.filename}</p>
                  <p className="text-xs text-gray-500">
                    {doc.chunks} chunks • {(doc.fileSize / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(doc.id)}
                className="p-2 hover:bg-red-100 text-red-500 rounded transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {documents.length === 0 && !error && (
        <p className="text-sm text-gray-500 text-center py-4">
          No documents uploaded yet. Start by uploading your study materials.
        </p>
      )}
    </div>
  );
};

export default DocumentUpload;
