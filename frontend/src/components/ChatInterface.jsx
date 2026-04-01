import React, { useState, useEffect, useRef } from "react";
import useStore from "../store/useStore.jsx";
import { queryRAG, recordMetric } from "../utils/api.js";
import { Send, Loader } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const ChatInterface = () => {
  const { userId, messages, loading, preferences } = useStore();
  const { addMessage, setLoading } = useStore();
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!input.trim()) return;

    // Add user message
    const userMessage = {
      id: Date.now(),
      type: "user",
      content: input,
      timestamp: new Date(),
    };

    addMessage(userMessage);
    setInput("");
    setLoading(true);
    setFeedback(null);

    try {
      const response = await queryRAG(userId, input, null);

      const assistantMessage = {
        id: Date.now() + 1,
        type: "assistant",
        content: response.data.response,
        retrievedDocs: response.data.retrievedDocs,
        appliedPreferences: response.data.preferences,
        timestamp: new Date(),
      };

      addMessage(assistantMessage);
    } catch (error) {
      const backendError =
        error?.response?.data?.error?.message ||
        error?.response?.data?.error ||
        error?.response?.data?.details ||
        error?.message ||
        "Unknown error";

      const errorMessage = {
        id: Date.now() + 1,
        type: "error",
        content: `Error: ${backendError}`,
        timestamp: new Date(),
      };

      addMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = async (messageId, rating) => {
    try {
      await recordMetric(userId, "feedback_score", rating);
      setFeedback(rating);
    } catch (error) {
      console.error("Error recording feedback:", error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-slate-50 to-slate-100 min-h-0">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <p className="text-lg font-semibold mb-2">Start Learning!</p>
              <p className="text-sm">Upload documents and ask questions to get personalized responses.</p>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[92%] lg:max-w-[86%] ${
                message.type === "user"
                  ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white"
                  : message.type === "error"
                  ? "bg-red-100 text-red-700 border border-red-200"
                  : "bg-white border border-slate-200"
              } rounded-xl p-4 shadow-sm`}
            >
              {message.type === "assistant" ? (
                <div className="markdown-content max-w-none text-slate-800">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      table: ({ ...props }) => (
                        <div className="my-4 overflow-x-auto rounded-lg border border-slate-200">
                          <table className="w-full border-collapse bg-white text-sm" {...props} />
                        </div>
                      ),
                      thead: ({ ...props }) => <thead className="bg-blue-50" {...props} />,
                      th: ({ ...props }) => (
                        <th
                          className="border-b border-slate-200 px-3 py-2 text-left font-semibold text-blue-900"
                          {...props}
                        />
                      ),
                      td: ({ ...props }) => (
                        <td className="border-b border-slate-100 px-3 py-2 align-top text-slate-700" {...props} />
                      ),
                      code: ({ inline, className, children, ...props }) =>
                        inline ? (
                          <code
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.85em] text-blue-900"
                            {...props}
                          >
                            {children}
                          </code>
                        ) : (
                          <code
                            className={`block overflow-x-auto rounded-lg bg-slate-900 px-4 py-3 text-slate-100 ${className || ""}`}
                            {...props}
                          >
                            {children}
                          </code>
                        ),
                      p: ({ ...props }) => <p className="mb-3 leading-7" {...props} />,
                      ul: ({ ...props }) => <ul className="mb-3 list-disc pl-5" {...props} />,
                      ol: ({ ...props }) => <ol className="mb-3 list-decimal pl-5" {...props} />,
                      h1: ({ ...props }) => <h1 className="mb-3 text-xl font-bold text-slate-900" {...props} />,
                      h2: ({ ...props }) => <h2 className="mb-2 text-lg font-semibold text-slate-900" {...props} />,
                      h3: ({ ...props }) => <h3 className="mb-2 text-base font-semibold text-slate-900" {...props} />,
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>

                  {message.retrievedDocs && message.retrievedDocs.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-600 mb-2">Sources:</p>
                      {Array.from(
                        new Set(
                          message.retrievedDocs.map(
                            (doc, idx) => doc.metadata?.source || `Source ${idx + 1}`
                          )
                        )
                      ).map((source, idx) => (
                        <p key={idx} className="text-xs text-slate-600 mb-1">
                          📄 {source}
                        </p>
                      ))}
                    </div>
                  )}

                  {message.appliedPreferences && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-600 mb-2">Applied Preferences:</p>
                      <div className="grid grid-cols-1 gap-1 text-xs text-slate-700">
                        <p>
                          Explanation: <span className="font-medium">{message.appliedPreferences.explanationLevel}</span>
                        </p>
                        <p>
                          Difficulty: <span className="font-medium">{message.appliedPreferences.difficultyLevel}</span>
                        </p>
                        <p>
                          Learning Style: <span className="font-medium">{message.appliedPreferences.learningStyle}</span>
                        </p>
                        <p>
                          Format: <span className="font-medium">{message.appliedPreferences.contentFormat}</span>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Feedback section */}
                  <div className="mt-3 pt-3 border-t border-slate-200 flex gap-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        onClick={() => handleFeedback(message.id, rating)}
                        className={`px-2 py-1 text-xs rounded ${
                          feedback === rating
                            ? "bg-blue-500 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        ★ {rating}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p>{message.content}</p>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center gap-2">
              <Loader className="animate-spin w-4 h-4" />
              <span className="text-sm text-gray-600">Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="border-t border-slate-200 bg-white/90 backdrop-blur p-4">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            disabled={loading}
            className="flex-1 border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-500 text-white rounded-lg px-4 py-2.5 hover:bg-blue-600 disabled:bg-slate-400 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
