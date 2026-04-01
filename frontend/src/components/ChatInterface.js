import React, { useState, useEffect, useRef } from "react";
import useStore from "../store/useStore";
import { queryRAG, recordMetric } from "../utils/api";
import { Send, Loader } from "lucide-react";
import ReactMarkdown from "react-markdown";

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
        timestamp: new Date(),
      };

      addMessage(assistantMessage);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        type: "error",
        content: `Error: ${error.message}`,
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
    <div className="flex flex-col h-full bg-gray-50">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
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
              className={`max-w-md lg:max-w-xl ${
                message.type === "user"
                  ? "bg-blue-500 text-white"
                  : message.type === "error"
                  ? "bg-red-100 text-red-700"
                  : "bg-white border border-gray-200"
              } rounded-lg p-4 shadow-sm`}
            >
              {message.type === "assistant" ? (
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{message.content}</ReactMarkdown>

                  {message.retrievedDocs && message.retrievedDocs.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs font-semibold text-gray-600 mb-2">Sources:</p>
                      {message.retrievedDocs.map((doc, idx) => (
                        <p key={idx} className="text-xs text-gray-600 mb-1">
                          📄 {doc.metadata?.source || `Source ${idx + 1}`}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Feedback section */}
                  <div className="mt-3 pt-3 border-t border-gray-200 flex gap-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        onClick={() => handleFeedback(message.id, rating)}
                        className={`px-2 py-1 text-xs rounded ${
                          feedback === rating
                            ? "bg-blue-500 text-white"
                            : "bg-gray-200 text-gray-700 hover:bg-gray-300"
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
            <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm flex items-center gap-2">
              <Loader className="animate-spin w-4 h-4" />
              <span className="text-sm text-gray-600">Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="border-t border-gray-200 bg-white p-4">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            disabled={loading}
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-500 text-white rounded-lg px-4 py-2 hover:bg-blue-600 disabled:bg-gray-400 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
