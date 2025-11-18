import {makeAutoObservable, runInAction} from 'mobx';
import {makePersistable} from 'mobx-persist-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {LlamaContext} from '@pocketpalai/llama.rn';
import DatabaseService from '../services/DatabaseService';
import {queryExpander} from '../services/QueryExpander';
import {relevanceScorer} from '../services/RelevanceScorer';
import {RetrievedDocument, RetrievalConfig, ScoredDocument} from '../types';

/**
 * RAG Store
 * 
 * Manages RAG state including:
 * - RAG enabled/disabled
 * - Retrieved documents for current query
 * - RAG configuration settings
 * - Knowledge base database connection
 */

class RAGStore {
  // RAG settings
  settings: RetrievalConfig = {
    enabled: true,
    topK: 3, // Exactly 3 chunks - no more, no less
    bm25Weight: 0.4,
    semanticWeight: 0.6,
    minRelevance: 0.1,
    expandNeighbors: false, // ❌ DISABLED: Return exactly 3 chunks, no neighbors
    neighborCount: 1,
    maxContextChunks: 3, // Limit to exactly 3 chunks
    // Advanced pipeline settings:
    useQueryExpansion: true, // ✅ ENABLED: Generate alternate queries
    queryVariants: 3,
    useLLMReranking: true, // ✅ ENABLED: Filter by LLM relevance
    llmRelevanceThreshold: 0.6, // Only keep chunks scored >=60% relevant
    // Dual threshold settings:
    bm25Threshold: 0.1, // Minimum BM25 score required (lowered for hash-based embeddings)
    semanticThreshold: 0.15, // Minimum semantic similarity required (lowered for hash-based embeddings)
  };

  // Current retrieval state
  isRetrieving: boolean = false;
  lastRetrievedDocuments: RetrievedDocument[] = [];
  lastQuery: string = '';
  retrievalError: string | null = null;

  // Database state
  isDbInitialized: boolean = false;
  dbError: string | null = null;
  selectedKBId: string = 'critical-priority';

  // Pipeline progress state
  pipelineStep: string = '';
  queryVariants: string[] = [];
  retrievalProgress: number = 0;
  scoringProgress: {total: number; completed: number} = {total: 0, completed: 0};
  intermediateScores: Array<{chunkId: string; score: number}> = [];

  constructor() {
    makeAutoObservable(this);

    // Persist settings
    makePersistable(this, {
      name: 'RAGStore',
      properties: ['settings', 'selectedKBId'],
      storage: AsyncStorage,
    });
  }

  /**
   * Initialize the knowledge database
   */
  async initializeDatabase(): Promise<void> {
    if (this.isDbInitialized) {
      console.log('[RAGStore] Database already initialized');
      return;
    }

    try {
      runInAction(() => {
        this.dbError = null;
      });

      console.log('[RAGStore] Initializing knowledge database...');
      await DatabaseService.initialize();

      runInAction(() => {
        this.isDbInitialized = true;
      });

      console.log('[RAGStore] ✓ Knowledge database initialized successfully');
    } catch (error: any) {
      console.error('[RAGStore] Error initializing knowledge database:', error);
      console.error('[RAGStore] ⚠️ RAG will be unavailable, but app will continue normally');
      runInAction(() => {
        this.dbError = error?.message || String(error) || 'Failed to initialize knowledge database';
        this.isDbInitialized = false;
      });
      // Don't throw - allow app to continue without RAG
    }
  }

  /**
   * Retrieve relevant documents for a query
   */
  async retrieveDocuments(query: string): Promise<RetrievedDocument[]> {
    if (!this.isDbInitialized) {
      try {
        await this.initializeDatabase();
      } catch (initError: any) {
        console.warn('[RAGStore] ⚠️ Database initialization failed, returning empty results');
        return [];
      }
    }

    // If DB initialization failed, return empty
    if (!this.isDbInitialized || this.dbError) {
      console.log('[RAGStore] ⚠️ Knowledge database not available, returning empty results');
      return [];
    }

    if (!this.settings.enabled) {
      console.log('[RAGStore] RAG is disabled, skipping retrieval');
      return [];
    }

    runInAction(() => {
      this.isRetrieving = true;
      this.retrievalError = null;
      this.lastQuery = query;
    });

    try {
      const startTime = Date.now();
      
      // Tokenize query
      const terms = this.tokenize(query);
      console.log(`[RAGStore] Query terms:`, terms);

      // DUAL-SCORE APPROACH: Score ALL 634 chunks with BOTH methods
      console.log('[RAGStore] 📊 Scoring all 634 chunks with BM25 + Semantic...');

      // Get ALL documents (no limit)
      const allDocs = await DatabaseService.getDocumentsByKB(this.selectedKBId);
      console.log(`[RAGStore] Retrieved ${allDocs.length} total chunks`);

      // Score all with BM25
      const bm25Results = await DatabaseService.searchBM25(
        this.selectedKBId,
        terms,
        allDocs.length // Score all, not just top 20
      );

      if (bm25Results.length === 0) {
        runInAction(() => {
          this.lastRetrievedDocuments = [];
          this.isRetrieving = false;
        });
        return [];
      }

      // Score all with semantic similarity
      console.log('[RAGStore] 🔄 Adding semantic scores for all chunks...');
      const semanticResults = await DatabaseService.rerankWithSemanticSimilarity(
        query,
        bm25Results
      );

      // Normalize scores to 0-1
      const maxBM25 = Math.max(...semanticResults.map(r => r.score));
      
      // DUAL THRESHOLD FILTER: Keep only chunks that pass BOTH thresholds
      const bm25Threshold = this.settings.bm25Threshold || 0.3;
      const semanticThreshold = this.settings.semanticThreshold || 0.5;
      
      const passedBoth: RetrievedDocument[] = [];
      
      for (const result of semanticResults) {
        const normalizedBM25 = maxBM25 > 0 ? result.score / maxBM25 : 0;
        const semanticScore = result.semanticScore || 0;
        
        // Check if passes BOTH thresholds
        if (normalizedBM25 >= bm25Threshold && semanticScore >= semanticThreshold) {
          // Calculate combined score for those that passed both
          const hybridScore = (normalizedBM25 * this.settings.bm25Weight) + (semanticScore * this.settings.semanticWeight);
          
          passedBoth.push({
            doc: result.doc,
            score: hybridScore,
            bm25Score: normalizedBM25,
            semanticScore: semanticScore,
          });
        }
      }
      
      console.log(`[RAGStore] ✅ ${passedBoth.length} chunks passed BOTH thresholds (BM25>=${bm25Threshold}, Semantic>=${semanticThreshold})`);

      // Sort by combined score and take top K
      passedBoth.sort((a, b) => b.score - a.score);
      let results = passedBoth.slice(0, this.settings.topK);
      
      console.log(`[RAGStore] 📋 Top ${results.length} chunks selected`);

      // Apply neighborhood expansion if enabled
      if (this.settings.expandNeighbors && results.length > 0) {
        console.log(`[RAGStore] 🔍 Expanding with ±${this.settings.neighborCount} neighbors...`);
        results = await this.expandWithNeighbors(
          results,
          this.settings.neighborCount || 1,
          this.settings.maxContextChunks || 8
        );
        console.log(`[RAGStore] ✅ Expanded to ${results.length} chunks`);
      }

      const duration = Date.now() - startTime;
      console.log(`[RAGStore] Retrieved ${results.length} documents in ${duration}ms`);

      runInAction(() => {
        this.lastRetrievedDocuments = results;
        this.isRetrieving = false;
      });

      return results;
    } catch (error: any) {
      console.error('[RAGStore] Error retrieving documents:', error);
      runInAction(() => {
        this.retrievalError = error?.message || 'Failed to retrieve documents';
        this.lastRetrievedDocuments = [];
        this.isRetrieving = false;
      });
      return [];
    }
  }

  /**
   * Advanced retrieval with query expansion and LLM relevance filtering
   * @param query - Original user query
   * @param llmContext - Loaded LLM context for query expansion and scoring
   */
  async retrieveDocumentsAdvanced(
    query: string,
    llmContext: LlamaContext
  ): Promise<{documents: RetrievedDocument[]; stats: any}> {
    console.log('[RAGStore] 🚀 Starting advanced retrieval pipeline...');
    const pipelineStart = Date.now();
    const stats: any = {};

    try {
      // Step 1: Query Expansion
      let queries = [query];
      if (this.settings.useQueryExpansion) {
        console.log('[RAGStore] 📝 Step 1: Query Expansion...');
        const expansionStart = Date.now();
        const expanded = await queryExpander.expandQuery(
          llmContext,
          query,
          this.settings.queryVariants || 3
        );
        queries = expanded.variants;
        stats.queryExpansionTime = Date.now() - expansionStart;
        stats.expandedQueries = queries;
        console.log(`[RAGStore] ✅ Generated ${queries.length} query variants in ${stats.queryExpansionTime}ms`);
      } else {
        console.log('[RAGStore] ⏭️  Skipping query expansion (disabled)');
        stats.expandedQueries = [query];
      }

      // Step 2: Fan-out Retrieval
      console.log('[RAGStore] 🔍 Step 2: Fan-out Retrieval...');
      const retrievalStart = Date.now();
      const allResults = new Map<string, RetrievedDocument>();
      
      for (const q of queries) {
        console.log(`[RAGStore]   Retrieving for: "${q}"`);
        const results = await this.retrieveDocuments(q);
        console.log(`[RAGStore]   Found ${results.length} chunks`);
        results.forEach(r => {
          // Deduplicate by doc.id, keep highest score
          const existing = allResults.get(r.doc.id);
          if (!existing || r.score > existing.score) {
            allResults.set(r.doc.id, r);
          }
        });
      }

      let combinedResults = Array.from(allResults.values());
      stats.retrievalTime = Date.now() - retrievalStart;
      console.log(`[RAGStore] ✅ Combined ${combinedResults.length} unique chunks in ${stats.retrievalTime}ms`);

      // Step 3: LLM-based Relevance Filtering
      if (this.settings.useLLMReranking && combinedResults.length > 0) {
        console.log('[RAGStore] 🤖 Step 3: LLM Relevance Filtering...');
        const filterStart = Date.now();
        const scored = await relevanceScorer.batchScore(
          llmContext,
          query,
          combinedResults,
          5 // Score 5 at a time
        );

        // Filter by LLM relevance threshold
        const threshold = this.settings.llmRelevanceThreshold || 0.6;
        combinedResults = scored.filter(s => (s.llmRelevanceScore || 0) >= threshold);
        stats.relevanceFilteringTime = Date.now() - filterStart;
        stats.llmRelevanceScores = scored.map(s => s.llmRelevanceScore);
        console.log(`[RAGStore] ✅ ${combinedResults.length} chunks passed threshold (${threshold}) in ${stats.relevanceFilteringTime}ms`);
      } else {
        console.log('[RAGStore] ⏭️  Skipping LLM reranking (disabled)');
      }

      // Step 4: Take top N
      const topResults = combinedResults
        .sort((a, b) => {
          // Sort by LLM score if available, otherwise by BM25 score
          const scoreA = (a as ScoredDocument).llmRelevanceScore || a.score;
          const scoreB = (b as ScoredDocument).llmRelevanceScore || b.score;
          return scoreB - scoreA;
        })
        .slice(0, this.settings.maxContextChunks || 8);

      stats.totalTime = Date.now() - pipelineStart;
      stats.finalChunkCount = topResults.length;

      console.log(`[RAGStore] 🎉 Advanced pipeline complete in ${stats.totalTime}ms`);
      console.log(`[RAGStore] Final: ${topResults.length} chunks selected`);

      return {documents: topResults, stats};
    } catch (error) {
      console.error('[RAGStore] ❌ Error in advanced pipeline:', error);
      // Fallback to simple retrieval
      console.log('[RAGStore] 🔄 Falling back to simple retrieval...');
      const results = await this.retrieveDocuments(query);
      return {documents: results, stats: {totalTime: Date.now() - pipelineStart, fallback: true}};
    }
  }

  /**
   * Advanced retrieval with query expansion and LLM reranking
   */
  async retrieveDocumentsAdvanced(
    query: string,
    llmContext: LlamaContext
  ): Promise<{documents: RetrievedDocument[]; stats: any}> {
    const startTime = Date.now();
    const stats: any = {};

    console.log('[RAGStore] 🚀 Starting advanced retrieval pipeline...');

    try {
      // Step 1: Query Expansion (if enabled)
      let queries = [query];
      if (this.settings.useQueryExpansion) {
        console.log('[RAGStore] 📝 Step 1: Query Expansion...');
        runInAction(() => {
          this.pipelineStep = '🔍 Expanding query...';
          this.queryVariants = [];
        });
        
        const expansionStart = Date.now();
        
        const expanded = await queryExpander.expandQuery(
          llmContext,
          query,
          this.settings.queryVariants || 3,
          (variant) => {
            runInAction(() => {
              if (variant.includes('"')) {
                this.queryVariants.push(variant);
              }
              this.pipelineStep = variant;
            });
          }
        );
        
        queries = expanded.variants;
        stats.queryExpansionTime = Date.now() - expansionStart;
        stats.expandedQueries = queries;
        
        console.log(`[RAGStore] ✅ Generated ${queries.length} query variants in ${stats.queryExpansionTime}ms`);
        queries.forEach((q, i) => console.log(`  ${i + 1}. "${q}"`));
      }

      // Step 2: Fan-out Retrieval
      console.log('[RAGStore] 🔍 Step 2: Fan-out retrieval...');
      runInAction(() => {
        this.pipelineStep = '📚 Retrieving documents...';
        this.retrievalProgress = 0;
      });
      
      const retrievalStart = Date.now();
      const allResults = new Map<string, RetrievedDocument>();
      
      for (let i = 0; i < queries.length; i++) {
        const q = queries[i];
        
        runInAction(() => {
          this.pipelineStep = `📚 Searching: "${q}"`;
          this.retrievalProgress = ((i + 1) / queries.length) * 100;
        });
        
        console.log(`[RAGStore]   Retrieving for: "${q}"`);
        const results = await this.retrieveDocuments(q);
        
        results.forEach(r => {
          const existing = allResults.get(r.doc.id);
          if (!existing || r.score > existing.score) {
            allResults.set(r.doc.id, {
              ...r,
              sourceQuery: q,
            });
          }
        });
      }

      let combinedResults = Array.from(allResults.values());
      stats.retrievalTime = Date.now() - retrievalStart;
      console.log(`[RAGStore] ✅ Retrieved ${combinedResults.length} unique chunks in ${stats.retrievalTime}ms`);

      // Step 3: LLM Relevance Filtering (if enabled)
      if (this.settings.useLLMReranking && combinedResults.length > 0) {
        console.log('[RAGStore] 🤖 Step 3: LLM relevance scoring...');
        runInAction(() => {
          this.pipelineStep = '🤖 Scoring relevance...';
          this.scoringProgress = {total: combinedResults.length, completed: 0};
        });
        
        const scoringStart = Date.now();
        
        const scored = await relevanceScorer.smartScore(
          llmContext,
          query, // Use original query for scoring
          combinedResults,
          0.8, // High confidence threshold
          (progress) => {
            runInAction(() => {
              this.pipelineStep = progress.current || 'Scoring...';
              this.scoringProgress = {
                total: progress.total,
                completed: progress.completed
              };
            });
          }
        );

        stats.relevanceFilteringTime = Date.now() - scoringStart;
        
        // Filter by threshold
        const threshold = this.settings.llmRelevanceThreshold || 0.6;
        combinedResults = scored.filter(s => (s.llmRelevanceScore || 0) >= threshold);
        
        console.log(`[RAGStore] ✅ ${combinedResults.length} chunks passed relevance threshold (>=${threshold}) in ${stats.relevanceFilteringTime}ms`);
      }

      // Step 4: Take top N and apply neighborhood expansion if needed
      let finalResults = combinedResults
        .sort((a, b) => (b.llmRelevanceScore || b.score) - (a.llmRelevanceScore || a.score))
        .slice(0, this.settings.maxContextChunks || 8);

      stats.totalTime = Date.now() - startTime;
      console.log(`[RAGStore] ✅ Advanced pipeline complete in ${stats.totalTime}ms`);
      console.log(`[RAGStore] Pipeline: ${stats.queryExpansionTime || 0}ms expansion + ${stats.retrievalTime}ms retrieval + ${stats.relevanceFilteringTime || 0}ms scoring`);

      runInAction(() => {
        this.lastRetrievedDocuments = finalResults;
        this.isRetrieving = false;
        this.pipelineStep = '✅ Complete!';
        // Clear progress after a delay
        setTimeout(() => {
          runInAction(() => {
            this.pipelineStep = '';
            this.queryVariants = [];
            this.retrievalProgress = 0;
            this.scoringProgress = {total: 0, completed: 0};
          });
        }, 2000);
      });

      return {documents: finalResults, stats};
    } catch (error: any) {
      console.error('[RAGStore] Error in advanced retrieval:', error);
      stats.totalTime = Date.now() - startTime;
      stats.error = error?.message;
      
      runInAction(() => {
        this.pipelineStep = '❌ Error occurred';
        this.isRetrieving = false;
      });
      
      // Fallback to simple retrieval
      const fallbackResults = await this.retrieveDocuments(query);
      return {documents: fallbackResults, stats};
    }
  }

  /**
   * Tokenize query into terms
   */
  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length > 2);
  }

  /**
   * Expand results with neighboring chunks
   */
  private async expandWithNeighbors(
    results: RetrievedDocument[],
    neighborCount: number,
    maxTotal: number
  ): Promise<RetrievedDocument[]> {
    const expanded = new Map<string, RetrievedDocument>();
    
    // Add original matches first
    results.forEach(r => expanded.set(r.doc.id, r));
    
    // For each result, get neighboring chunks
    for (const result of results) {
      if (expanded.size >= maxTotal) break;
      
      try {
        const neighbors = await DatabaseService.getNeighborChunks(
          result.doc.source_file,
          result.doc.chunk_index,
          neighborCount
        );
        
        // Add neighbors with score decay
        neighbors.forEach(neighbor => {
          if (!expanded.has(neighbor.id) && expanded.size < maxTotal) {
            const distance = Math.abs(neighbor.chunk_index - result.doc.chunk_index);
            const decayFactor = Math.pow(0.7, distance);
            
            expanded.set(neighbor.id, {
              doc: neighbor,
              score: result.score * decayFactor,
              bm25Score: result.bm25Score * decayFactor,
              semanticScore: result.semanticScore * decayFactor,
              isNeighbor: true,
              distance: distance,
              originalMatchId: result.doc.id
            });
          }
        });
      } catch (error) {
        console.warn(`[RAGStore] Failed to get neighbors for chunk ${result.doc.chunk_index}:`, error);
      }
    }
    
    // Sort by source document, then by chunk_index
    return Array.from(expanded.values()).sort((a, b) => {
      if (a.doc.source_file !== b.doc.source_file) {
        return b.score - a.score;
      }
      return a.doc.chunk_index - b.doc.chunk_index;
    });
  }

  /**
   * Format retrieved documents as context for LLM
   */
  formatContext(results?: RetrievedDocument[]): string {
    const docs = results || this.lastRetrievedDocuments;
    if (!docs || docs.length === 0) return '';
    
    // CRITICAL: Citation instructions FIRST (before any content)
    let context = '📋 YOU MUST CITE SOURCES USING THIS FORMAT:\n';
    context += 'After EVERY fact, add: [Source #X]\n\n';
    
    context += 'EXAMPLE ANSWER:\n';
    context += '─────────────────\n';
    context += 'To find water in the desert:\n\n';
    context += '1. Look for green vegetation [Source #1]\n';
    context += '2. Follow animal tracks to sources [Source #1]\n';
    context += '3. Check rock formations and valley floors [Source #2]\n\n';
    context += 'SAFETY: Never drink untreated water [Source #3]\n';
    context += '─────────────────\n\n';
    
    context += '=== SOURCES (cite using [Source #X]) ===\n\n';
    
    // Number sources sequentially for easy citation
    docs.forEach((chunk, idx) => {
      const sourceNum = idx + 1;
      context += `[Source #${sourceNum}] ${chunk.doc.title} - Chunk ${chunk.doc.chunk_index}\n`;
      context += chunk.doc.content;
      context += '\n\n';
    });
    
    context += '=== END SOURCES ===\n\n';
    context += 'NOW ANSWER THE QUESTION:\n';
    context += 'Remember: Use [Source #1], [Source #2], etc. after each fact!\n';
    
    return context;
  }

  /**
   * Get document title from filename
   */
  private getDocumentTitle(filename: string): string {
    const titles: Record<string, string> = {
      'FM21-76': 'US Army Survival Manual (FM 21-76)',
      'FM4-25.11': 'First Aid Manual (FM 4-25.11)',
      'sh_21-76': 'Ranger Handbook (SH 21-76)',
      'completeguidetoh00unit': 'Complete Guide to Home Canning',
      'CAT10947094': 'Victory Garden Manual'
    };
    
    for (const [key, title] of Object.entries(titles)) {
      if (filename.includes(key)) return title;
    }
    return filename;
  }

  /**
   * Clear last retrieved documents
   */
  clearRetrievedDocuments(): void {
    runInAction(() => {
      this.lastRetrievedDocuments = [];
      this.lastQuery = '';
      this.retrievalError = null;
    });
  }

  /**
   * Toggle RAG enabled/disabled
   */
  toggleEnabled(): void {
    runInAction(() => {
      this.settings.enabled = !this.settings.enabled;
    });
  }

  /**
   * Update RAG settings
   */
  updateSettings(newSettings: Partial<RetrievalConfig>): void {
    runInAction(() => {
      this.settings = {...this.settings, ...newSettings};
    });
  }

  /**
   * Reset settings to defaults
   */
  resetSettings(): void {
    runInAction(() => {
      this.settings = {
        enabled: true,
        topK: 5,
        bm25Weight: 0.4,
        semanticWeight: 0.6,
        minRelevance: 0.1,
    expandNeighbors: true,
    neighborCount: 1,
    maxContextChunks: 8,
    // Advanced pipeline settings:
    useQueryExpansion: false, // Default off for performance
    queryVariants: 3,
    useLLMReranking: false, // Default off for performance
    llmRelevanceThreshold: 0.6,
  };
    });
  }

  /**
   * Get stats about retrieved documents
   */
  get retrievalStats() {
    if (!this.lastRetrievedDocuments || this.lastRetrievedDocuments.length === 0) {
      return null;
    }

    const avgRelevance =
      this.lastRetrievedDocuments.reduce((sum, r) => sum + r.score, 0) /
      this.lastRetrievedDocuments.length;

    const totalChars = this.lastRetrievedDocuments.reduce(
      (sum, r) => sum + r.doc.content.length,
      0,
    );

    const neighborCount = this.lastRetrievedDocuments.filter(r => r.isNeighbor).length;

    return {
      count: this.lastRetrievedDocuments.length,
      directMatches: this.lastRetrievedDocuments.length - neighborCount,
      neighbors: neighborCount,
      averageRelevance: avgRelevance,
      totalCharacters: totalChars,
      query: this.lastQuery,
    };
  }
}

export const ragStore = new RAGStore();
