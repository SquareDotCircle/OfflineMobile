import {tokenize, calculateIDF} from '../../utils';
import {WikipediaArticle, BM25Score} from '../../types';

/**
 * BM25 Search Implementation
 * 
 * BM25 is a probabilistic ranking function used for keyword-based search.
 * It considers term frequency, document frequency, and document length normalization.
 */

const K1 = 1.5; // Term frequency saturation parameter
const B = 0.75; // Length normalization parameter

export class BM25Search {
  private documentFrequencies: Map<string, number> = new Map();
  private totalDocuments: number = 0;
  private avgDocumentLength: number = 0;

  /**
   * Initialize BM25 with document statistics from the database
   */
  async initialize(db: any): Promise<void> {
    try {
      // Load BM25 index from database
      const indexQuery = 'SELECT term, document_frequencies FROM bm25_index';
      const results = await this.executeQuery(db, indexQuery);

      results.forEach((row: any) => {
        this.documentFrequencies.set(row.term, parseInt(row.document_frequencies, 10));
      });

      // Get total documents
      const metadataQuery = 'SELECT value FROM metadata WHERE key = ?';
      const totalDocs = await this.executeQuery(db, metadataQuery, ['total_articles']);
      this.totalDocuments = parseInt(totalDocs[0]?.value || '0', 10);

      // Calculate average document length
      const avgLengthQuery = 'SELECT AVG(word_count) as avg_length FROM articles';
      const avgResult = await this.executeQuery(db, avgLengthQuery);
      this.avgDocumentLength = parseFloat(avgResult[0]?.avg_length || '0');

      console.log(`BM25 initialized: ${this.documentFrequencies.size} terms, ${this.totalDocuments} documents`);
    } catch (error) {
      console.error('Error initializing BM25:', error);
      throw error;
    }
  }

  /**
   * Execute SQL query (abstracted for different SQLite implementations)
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
   * Calculate BM25 score for a single document
   */
  private calculateScore(
    queryTerms: string[],
    documentTokens: string[],
    documentLength: number,
  ): number {
    let score = 0;

    const termFrequencies = new Map<string, number>();
    documentTokens.forEach(token => {
      termFrequencies.set(token, (termFrequencies.get(token) || 0) + 1);
    });

    queryTerms.forEach(queryTerm => {
      const tf = termFrequencies.get(queryTerm) || 0;
      if (tf === 0) return;

      const idf = calculateIDF(queryTerm, this.documentFrequencies, this.totalDocuments);
      
      const lengthNorm = 1 - B + (B * documentLength) / this.avgDocumentLength;
      const tfNorm = (tf * (K1 + 1)) / (tf + K1 * lengthNorm);
      
      score += idf * tfNorm;
    });

    return score;
  }

  /**
   * Search for relevant articles using BM25
   * Returns top K candidates for further reranking
   */
  async search(
    db: any,
    query: string,
    topK: number = 20,
  ): Promise<BM25Score[]> {
    const queryTerms = tokenize(query);
    
    if (queryTerms.length === 0) {
      return [];
    }

    try {
      // Get candidate articles that contain at least one query term
      // For better performance, we first filter by matching terms
      const placeholders = queryTerms.map(() => '?').join(',');
      const candidatesQuery = `
        SELECT DISTINCT a.id, a.title, a.content, a.word_count
        FROM articles a
        WHERE ${queryTerms.map((_, i) => `a.content LIKE ?`).join(' OR ')}
        LIMIT 100
      `;
      
      const likeParams = queryTerms.map(term => `%${term}%`);
      const candidates = await this.executeQuery(db, candidatesQuery, likeParams);

      // Calculate BM25 scores for candidates
      const scores: BM25Score[] = candidates.map(doc => {
        const documentTokens = tokenize(doc.content);
        const score = this.calculateScore(
          queryTerms,
          documentTokens,
          doc.word_count,
        );

        return {
          articleId: doc.id,
          score,
        };
      });

      // Sort by score and return top K
      scores.sort((a, b) => b.score - a.score);
      return scores.slice(0, topK);

    } catch (error) {
      console.error('Error in BM25 search:', error);
      return [];
    }
  }

  /**
   * Get full article details for article IDs
   */
  async getArticles(db: any, articleIds: string[]): Promise<WikipediaArticle[]> {
    if (articleIds.length === 0) return [];

    try {
      const placeholders = articleIds.map(() => '?').join(',');
      const query = `
        SELECT id, title, content, word_count
        FROM articles
        WHERE id IN (${placeholders})
      `;

      const results = await this.executeQuery(db, query, articleIds);
      
      return results.map(row => ({
        id: row.id,
        title: row.title,
        content: row.content,
        wordCount: row.word_count,
      }));
    } catch (error) {
      console.error('Error fetching articles:', error);
      return [];
    }
  }
}

export const bm25Search = new BM25Search();

