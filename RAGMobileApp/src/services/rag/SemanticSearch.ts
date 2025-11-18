import {cosineSimilarity} from '../../utils';
import {WikipediaArticle, BM25Score} from '../../types';

/**
 * Semantic Search Implementation
 * 
 * Uses embeddings to find semantically similar articles.
 * In a full implementation, this would use a lightweight on-device
 * embedding model. For now, we'll use pre-computed embeddings.
 */

export class SemanticSearch {
  private embeddingDimensions: number = 384; // all-MiniLM-L6-v2
  private isInitialized: boolean = false;

  /**
   * Initialize semantic search
   */
  async initialize(db: any): Promise<void> {
    try {
      // Check if embeddings exist
      const query = 'SELECT value FROM metadata WHERE key = ?';
      const results = await this.executeQuery(db, query, ['embedding_dimensions']);
      
      if (results.length > 0) {
        this.embeddingDimensions = parseInt(results[0].value, 10);
        this.isInitialized = this.embeddingDimensions > 0;
      }

      if (this.isInitialized) {
        console.log(`Semantic search initialized with ${this.embeddingDimensions}D embeddings`);
      } else {
        console.log('Semantic search: No embeddings available (BM25-only mode)');
      }
    } catch (error) {
      console.error('Error initializing semantic search:', error);
      this.isInitialized = false;
    }
  }

  /**
   * Execute SQL query
   */
  private async executeQuery(db: any, query: string, params: any[] = []): Promise<any[]> {
    return new Promise((resolve, reject) => {
      db.executeSql(
        query,
        params,
        (_: any, results: any) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            rows.push(results.rows.item(i));
          }
          resolve(rows);
        },
        (_: any, error: any) => reject(error),
      );
    });
  }

  /**
   * Get embedding for an article
   */
  private async getEmbedding(db: any, articleId: string): Promise<Float32Array | null> {
    try {
      const query = 'SELECT embedding FROM embeddings WHERE article_id = ?';
      const results = await this.executeQuery(db, query, [articleId]);
      
      if (results.length === 0) return null;

      // Convert blob to Float32Array
      const blob = results[0].embedding;
      const buffer = new ArrayBuffer(blob.length);
      const view = new Uint8Array(buffer);
      
      for (let i = 0; i < blob.length; i++) {
        view[i] = blob[i];
      }
      
      return new Float32Array(buffer);
    } catch (error) {
      console.error('Error getting embedding:', error);
      return null;
    }
  }

  /**
   * Generate query embedding (placeholder)
   * In production, this would use an on-device embedding model
   * For now, we'll use a simplified approach based on the query terms
   */
  private async generateQueryEmbedding(query: string): Promise<Float32Array> {
    // This is a placeholder that creates a simple embedding based on character frequencies
    // In production, you would use @react-native-ml-kit or similar for on-device inference
    const embedding = new Float32Array(this.embeddingDimensions);
    
    // Simple hash-based embedding (not semantically meaningful, but fast)
    for (let i = 0; i < query.length; i++) {
      const charCode = query.charCodeAt(i);
      const index = charCode % this.embeddingDimensions;
      embedding[index] += 1 / query.length;
    }
    
    // Normalize
    let norm = 0;
    for (let i = 0; i < embedding.length; i++) {
      norm += embedding[i] * embedding[i];
    }
    norm = Math.sqrt(norm);
    
    if (norm > 0) {
      for (let i = 0; i < embedding.length; i++) {
        embedding[i] /= norm;
      }
    }
    
    return embedding;
  }

  /**
   * Rerank BM25 candidates using semantic similarity
   */
  async rerank(
    db: any,
    query: string,
    candidates: BM25Score[],
    topK: number = 5,
  ): Promise<Array<{articleId: string; semanticScore: number}>> {
    if (!this.isInitialized || candidates.length === 0) {
      // If no embeddings, return candidates as-is with default score
      return candidates.slice(0, topK).map(c => ({
        articleId: c.articleId,
        semanticScore: 0.5, // Neutral score
      }));
    }

    try {
      // Generate query embedding
      const queryEmbedding = await this.generateQueryEmbedding(query);

      // Calculate semantic similarity for each candidate
      const scores = await Promise.all(
        candidates.map(async candidate => {
          const articleEmbedding = await this.getEmbedding(db, candidate.articleId);
          
          if (!articleEmbedding) {
            return {articleId: candidate.articleId, semanticScore: 0};
          }

          const similarity = cosineSimilarity(queryEmbedding, articleEmbedding);
          
          return {
            articleId: candidate.articleId,
            semanticScore: Math.max(0, Math.min(1, similarity)), // Normalize to [0, 1]
          };
        }),
      );

      // Sort by semantic score and return top K
      scores.sort((a, b) => b.semanticScore - a.semanticScore);
      return scores.slice(0, topK);

    } catch (error) {
      console.error('Error in semantic reranking:', error);
      // Fallback to returning candidates with default score
      return candidates.slice(0, topK).map(c => ({
        articleId: c.articleId,
        semanticScore: 0.5,
      }));
    }
  }

  /**
   * Check if semantic search is available
   */
  isAvailable(): boolean {
    return this.isInitialized;
  }
}

export const semanticSearch = new SemanticSearch();

