const { ChatGroq } = require("@langchain/groq");
const { PromptTemplate } = require("@langchain/core/prompts");
const { StringOutputParser } = require("@langchain/core/output_parsers");
const axios = require("axios");

class RAGPipeline {
  constructor() {
    this.provider = (
      process.env.LLM_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "groq")
    ).toLowerCase();
    this.groqModel = process.env.GROQ_MODEL || "moonshotai/kimi-k2-instruct";
    this.geminiModel = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    this.resolvedGeminiModel = null;

    if (this.provider === "groq") {
      this.llm = new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: this.groqModel,
        temperature: 0.7,
        maxTokens: 1024,
      });
    }

    this.promptTemplate = PromptTemplate.fromTemplate(`
You are a personalized AI tutor with the following user preferences:
- Explanation Level: {explanationLevel}
- Difficulty Level: {difficultyLevel}
- Learning Style: {learningStyle}
- Content Format: {contentFormat}

  These preferences are mandatory. Always adapt your response style to them and do not fall back to a generic style.
  If there is any conflict between user query wording and preference style, keep technical correctness and still follow the preference style.

Based on the user's learning progress and history, provide a helpful response.

User Query: {query}

Retrieved Context:
{context}

Previous Learning Context:
{memoryContext}

Please provide a response that:
1. Is appropriate for the {difficultyLevel} level
2. Uses {learningStyle} approach
3. Formats the answer as {contentFormat}
4. Explains at the {explanationLevel} level of detail
5. References the retrieved context when relevant
6. Clearly reflects the selected style in structure and wording

Response:
    `);
  }

  async generateWithGroq(input) {
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY is missing. Set it in backend/.env.");
    }

    if (!this.llm) {
      this.llm = new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: this.groqModel,
        temperature: 0.7,
        maxTokens: 1024,
      });
    }

    const chain = this.promptTemplate.pipe(this.llm).pipe(new StringOutputParser());
    return chain.invoke(input);
  }

  async resolveGeminiModel(apiKey) {
    if (this.resolvedGeminiModel) {
      return this.resolvedGeminiModel;
    }

    const requestedModel = this.geminiModel.replace(/^models\//, "");
    const listEndpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

    try {
      const listResponse = await axios.get(listEndpoint, { timeout: 20000 });
      const models = listResponse.data?.models || [];

      const generateContentModels = models
        .filter((model) => (model.supportedGenerationMethods || []).includes("generateContent"))
        .map((model) => (model.name || "").replace(/^models\//, ""));

      if (generateContentModels.length === 0) {
        throw new Error("No Gemini models with generateContent support are available");
      }

      if (generateContentModels.includes(requestedModel)) {
        this.resolvedGeminiModel = requestedModel;
        return this.resolvedGeminiModel;
      }

      const preferredOrder = [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-1.5-flash-latest",
        "gemini-1.5-flash",
      ];

      const preferredAvailable = preferredOrder.find((name) => generateContentModels.includes(name));
      this.resolvedGeminiModel = preferredAvailable || generateContentModels[0];
      console.warn(
        `[RAGPipeline] Requested Gemini model '${requestedModel}' not available. Falling back to '${this.resolvedGeminiModel}'.`
      );
      return this.resolvedGeminiModel;
    } catch (error) {
      const upstream = error?.response?.data?.error?.message || error.message;
      throw new Error(`Unable to resolve Gemini model: ${upstream}`);
    }
  }

  async generateWithGemini(prompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing. Set it in backend/.env.");
    }

    try {
      const modelName = await this.resolveGeminiModel(apiKey);
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${apiKey}`;

      const response = await axios.post(
        endpoint,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          },
        },
        {
          timeout: 45000,
          headers: { "Content-Type": "application/json" },
        }
      );

      const text = (response.data?.candidates?.[0]?.content?.parts || [])
        .map((part) => part.text || "")
        .join("\n")
        .trim();

      if (!text) {
        throw new Error("Gemini returned an empty response");
      }

      return text;
    } catch (error) {
      const upstream = error?.response?.data?.error?.message || error.message;
      throw new Error(`Gemini request failed: ${upstream}`);
    }
  }

  async generateResponse(query, retrievedDocs, preferences, memoryContext) {
    try {
      const contextStr = retrievedDocs
        .map((doc) => `- ${doc.pageContent}`)
        .join("\n");

      const memoryStr = JSON.stringify(memoryContext, null, 2);

      const input = {
        query,
        context: contextStr || "No relevant documents found.",
        explanationLevel: preferences.explanationLevel || "medium",
        difficultyLevel: preferences.difficultyLevel || "beginner",
        learningStyle: preferences.learningStyle || "step-by-step",
        contentFormat: preferences.contentFormat || "notes",
        memoryContext: memoryStr,
      };

      if (this.provider === "gemini") {
        const prompt = await this.promptTemplate.format(input);
        return await this.generateWithGemini(prompt);
      }

      const response = await this.generateWithGroq(input);

      return response;
    } catch (error) {
      console.error("Error generating response:", error);
      throw error;
    }
  }
}

module.exports = new RAGPipeline();
