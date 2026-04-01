import create from "zustand";

const useStore = create((set) => ({
  // User state
  userId: null,
  user: null,

  // Documents state
  documents: [],
  uploading: false,

  // Chat state
  messages: [],
  loading: false,

  // Preferences state
  preferences: {
    explanationLevel: "medium",
    difficultyLevel: "beginner",
    learningStyle: "step-by-step",
    contentFormat: "notes",
  },

  // Metrics state
  metrics: null,
  engagement: null,

  // Actions
  setUserId: (userId) => set({ userId }),
  setUser: (user) => set({ user }),

  setDocuments: (documents) => set({ documents }),
  addDocument: (doc) => set((state) => ({ documents: [...state.documents, doc] })),

  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  setLoading: (loading) => set({ loading }),
  setUploading: (uploading) => set({ uploading }),

  setPreferences: (preferences) => set({ preferences }),

  setMetrics: (metrics) => set({ metrics }),
  setEngagement: (engagement) => set({ engagement }),

  reset: () =>
    set({
      userId: null,
      user: null,
      documents: [],
      messages: [],
      loading: false,
      uploading: false,
      metrics: null,
    }),
}));

export default useStore;
