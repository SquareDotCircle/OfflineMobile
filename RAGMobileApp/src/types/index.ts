// Core types for the RAG Mobile App

export interface Model {
  id: string;
  name: string;
  filename: string;
  size: number;
  downloadUrl?: string;
  localPath?: string;
  isDownloaded: boolean;
  isLoaded: boolean;
  downloadProgress?: number;
  description?: string;
  contextWindow?: number;
  recommendedRagTokens?: number;
}

export interface Document {
  id: string;
  kb_id: string;
  title: string;
  source_file: string;
  category: string;
  chunk_index: number;
  content: string;
  word_count: number;
}

export interface RetrievedDocument {
  doc: Document;
  score: number;
  bm25Score: number;
  semanticScore: number;
  isNeighbor?: boolean;
  distance?: number;
  originalMatchId?: string;
  llmRelevanceScore?: number;
  llmReasoning?: string;
}

// Keep WikipediaArticle for backward compatibility (deprecated)
export interface WikipediaArticle {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  relevanceScore?: number;
}

export interface RetrievalConfig {
  enabled?: boolean;
  topK: number;
  bm25Weight: number;
  semanticWeight: number;
  minRelevance: number;
  expandNeighbors?: boolean;
  neighborCount?: number;
  maxContextChunks?: number;
  // Advanced pipeline settings:
  useQueryExpansion?: boolean;
  queryVariants?: number;
  useLLMReranking?: boolean;
  llmRelevanceThreshold?: number;
  // Dual threshold settings:
  bm25Threshold?: number;
  semanticThreshold?: number;
}

export interface ScoredDocument extends RetrievedDocument {
  llmRelevanceScore?: number;
  llmReasoning?: string;
}

// Deprecated: Use RetrievalConfig instead
export interface RAGSettings {
  enabled: boolean;
  topK: number; // Number of articles to retrieve
  bm25Weight: number; // Weight for BM25 score (0-1)
  semanticWeight: number; // Weight for semantic score (0-1)
  minRelevanceThreshold: number; // Minimum score threshold (0-1)
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  metadata?: {
    retrievedArticles?: WikipediaArticle[];
    retrievedDocuments?: RetrievedDocument[];
    tokensPerSecond?: number;
    totalTokens?: number;
    expandedQueries?: string[];
    llmRelevanceScores?: number[];
    ragFailed?: boolean;
    fallbackMode?: string;
    pipelineStats?: {
      queryExpansionTime?: number;
      retrievalTime?: number;
      relevanceFilteringTime?: number;
      totalTime?: number;
    };
  };
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  ragEnabled: boolean;
}

export interface User {
  id: string;
  name: string;
  avatar?: string;
}

export interface CompletionParams {
  temperature?: number;
  top_p?: number;
  top_k?: number;
  max_tokens?: number;
  stop?: string[];
  repeat_penalty?: number;
}

export interface EmbeddingVector {
  articleId: string;
  vector: Float32Array;
}

export interface BM25Score {
  articleId: string;
  score: number;
}

export interface SearchResult {
  article?: WikipediaArticle;  // Deprecated
  doc?: Document;  // New field
  bm25Score: number;
  semanticScore: number;
  combinedScore: number;
}

export interface DownloadProgress {
  bytesDownloaded: number;
  bytesTotal: number;
  progress: number;
}

