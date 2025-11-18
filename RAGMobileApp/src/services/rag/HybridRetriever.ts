import {bm25Search, BM25Search} from './BM25Search';
import {semanticSearch, SemanticSearch} from './SemanticSearch';
import {SearchResult, WikipediaArticle, RAGSettings} from '../../types';

/**
 * Hybrid Retrieval System
 * 
 * Combines BM25 keyword search with semantic search for optimal retrieval.
 * 
 * Process:
 * 1. BM25 pre-filters to get top 20 candidates based on keyword matching
 * 2. Semantic search reranks candidates based on semantic similarity
 * 3. Hybrid scoring combines both scores with configurable weights
 * 4. Returns top K most relevant articles
 */

export class HybridRetriever {
  private db: any = null;
  private bm25: BM25Search;
  private semantic: SemanticSearch;
  private isInitialized: boolean = false;

  constructor() {
    this.bm25 = bm25Search;
    this.semantic = semanticSearch;
  }

  /**
   * Initialize the retriever with a database connection
   */
  async initialize(db: any): Promise<void> {
    try {
      this.db = db;
      
      // Initialize both search components
      await Promise.all([
        this.bm25.initialize(db),
        this.semantic.initialize(db),
      ]);
      
      this.isInitialized = true;
      console.log('Hybrid retriever initialized successfully');
    } catch (error) {
      console.error('Error initializing hybrid retriever:', error);
      throw error;
    }
  }

  /**
   * Retrieve relevant articles for a query
   */
  async retrieve(
    query: string,
    settings: RAGSettings,
  ): Promise<SearchResult[]> {
    if (!this.isInitialized || !this.db) {
      throw new Error('Hybrid retriever not initialized');
    }

    if (!query || query.trim().length === 0) {
      return [];
    }

    try {
      console.log(`Retrieving articles for query: "${query}"`);
      
      // Step 1: BM25 pre-filtering (get top 20 candidates)
      const startBM25 = Date.now();
      const bm25Candidates = await this.bm25.search(this.db, query, 20);
      const bm25Time = Date.now() - startBM25;
      console.log(`BM25 search: ${bm25Candidates.length} candidates in ${bm25Time}ms`);

      if (bm25Candidates.length === 0) {
        console.log('No BM25 candidates found');
        return [];
      }

      // Step 2: Semantic reranking
      const startSemantic = Date.now();
      const semanticScores = await this.semantic.rerank(
        this.db,
        query,
        bm25Candidates,
        settings.topK,
      );
      const semanticTime = Date.now() - startSemantic;
      console.log(`Semantic reranking: ${semanticTime}ms`);

      // Step 3: Combine scores
      const combinedScores = this.combineScores(
        bm25Candidates,
        semanticScores,
        settings,
      );

      // Step 4: Filter by threshold
      const filtered = combinedScores.filter(
        s => s.combinedScore >= settings.minRelevanceThreshold,
      );

      // Step 5: Get full article details
      const articleIds = filtered.map(s => s.articleId);
      const articles = await this.bm25.getArticles(this.db, articleIds);

      // Step 6: Create search results
      const results: SearchResult[] = filtered
        .map(score => {
          const article = articles.find(a => a.id === score.articleId);
          if (!article) return null;

          return {
            article: {
              ...article,
              relevanceScore: score.combinedScore,
            },
            bm25Score: score.bm25Score,
            semanticScore: score.semanticScore,
            combinedScore: score.combinedScore,
          };
        })
        .filter((r): r is SearchResult => r !== null);

      console.log(`Retrieved ${results.length} relevant articles`);
      return results;

    } catch (error) {
      console.error('Error in hybrid retrieval:', error);
      return [];
    }
  }

  /**
   * Combine BM25 and semantic scores with configurable weights
   */
  private combineScores(
    bm25Scores: Array<{articleId: string; score: number}>,
    semanticScores: Array<{articleId: string; semanticScore: number}>,
    settings: RAGSettings,
  ): Array<{
    articleId: string;
    bm25Score: number;
    semanticScore: number;
    combinedScore: number;
  }> {
    // Create maps for quick lookup
    const bm25Map = new Map(bm25Scores.map(s => [s.articleId, s.score]));
    const semanticMap = new Map(semanticScores.map(s => [s.articleId, s.semanticScore]));

    // Get all unique article IDs
    const allIds = new Set([
      ...bm25Scores.map(s => s.articleId),
      ...semanticScores.map(s => s.articleId),
    ]);

    // Normalize BM25 scores to [0, 1]
    const maxBM25 = Math.max(...bm25Scores.map(s => s.score), 1);
    const minBM25 = Math.min(...bm25Scores.map(s => s.score), 0);
    const bm25Range = maxBM25 - minBM25 || 1;

    // Combine scores
    const combined = Array.from(allIds).map(articleId => {
      const rawBM25 = bm25Map.get(articleId) || 0;
      const bm25Normalized = (rawBM25 - minBM25) / bm25Range;
      const semantic = semanticMap.get(articleId) || 0;

      // Weighted combination
      const combinedScore =
        settings.bm25Weight * bm25Normalized +
        settings.semanticWeight * semantic;

      return {
        articleId,
        bm25Score: bm25Normalized,
        semanticScore: semantic,
        combinedScore,
      };
    });

    // Sort by combined score
    combined.sort((a, b) => b.combinedScore - a.combinedScore);

    return combined.slice(0, settings.topK);
  }

  /**
   * Check if retriever is ready
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Get retriever statistics
   */
  getStats() {
    return {
      initialized: this.isInitialized,
      semanticAvailable: this.semantic.isAvailable(),
    };
  }
}

export const hybridRetriever = new HybridRetriever();

