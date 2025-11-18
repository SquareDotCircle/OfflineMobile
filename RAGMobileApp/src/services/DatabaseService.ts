/**
 * DatabaseService - Manages access to the knowledge base SQLite database
 */

import SQLite from 'react-native-sqlite-storage';
import * as RNFS from '@dr.pogodin/react-native-fs';

SQLite.DEBUG(false);
SQLite.enablePromise(true);

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string;
  doc_count: number;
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

export interface Embedding {
  doc_id: string;
  embedding: Float32Array;
}

export interface BM25IndexEntry {
  term: string;
  doc_frequencies: Array<{ doc_id: string; freq: number }>;
}

class DatabaseService {
  private db: SQLite.SQLiteDatabase | null = null;
  private isInitialized = false;

  /**
   * Initialize the database connection
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      console.log('[DatabaseService] Initializing database...');
      
      // Open database connection
      // createFromLocation with '~' prefix looks in www folder (assets)
      // If database doesn't exist, it will be copied from assets automatically
      this.db = await SQLite.openDatabase({
        name: 'knowledge.db',
        location: 'default',
        createFromLocation: '~knowledge.db',
      });

      this.isInitialized = true;
      console.log('✓ Database service initialized');
      
      // Verify the database has tables
      const tables = await this.db.executeSql(
        "SELECT name FROM sqlite_master WHERE type='table'",
        []
      );
      console.log(`[DatabaseService] Database has ${tables[0].rows.length} tables`);
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.isInitialized = false;
    }
  }

  /**
   * Get all knowledge bases
   */
  async getKnowledgeBases(): Promise<KnowledgeBase[]> {
    try {
      await this.ensureInitialized();

      console.log('[DatabaseService] Querying knowledge_bases table...');
      const results = await this.db!.executeSql(
        'SELECT * FROM knowledge_bases',
        []
      );

      const kbs: KnowledgeBase[] = [];
      for (let i = 0; i < results[0].rows.length; i++) {
        kbs.push(results[0].rows.item(i));
      }

      console.log(`[DatabaseService] Found ${kbs.length} knowledge bases`);
      return kbs;
    } catch (error) {
      console.error('[DatabaseService] Error getting knowledge bases:', error);
      throw error;
    }
  }

  /**
   * Get documents by knowledge base ID
   */
  async getDocumentsByKB(kbId: string, limit?: number): Promise<Document[]> {
    await this.ensureInitialized();

    const query = limit
      ? 'SELECT * FROM documents WHERE kb_id = ? LIMIT ?'
      : 'SELECT * FROM documents WHERE kb_id = ?';
    
    const params = limit ? [kbId, limit] : [kbId];

    const results = await this.db!.executeSql(query, params);

    const docs: Document[] = [];
    for (let i = 0; i < results[0].rows.length; i++) {
      docs.push(results[0].rows.item(i));
    }

    return docs;
  }

  /**
   * Search documents using BM25 keyword search
   */
  async searchBM25(
    kbId: string,
    terms: string[],
    limit: number = 20
  ): Promise<{ doc: Document; score: number }[]> {
    await this.ensureInitialized();

    // Get document frequencies for each term
    const termDFs: Map<string, Array<{ doc_id: string; freq: number }>> = new Map();

    for (const term of terms) {
      const results = await this.db!.executeSql(
        'SELECT doc_frequencies FROM bm25_index WHERE kb_id = ? AND term = ?',
        [kbId, term.toLowerCase()]
      );

      if (results[0].rows.length > 0) {
        const docFreqs = JSON.parse(results[0].rows.item(0).doc_frequencies);
        termDFs.set(term, docFreqs);
      }
    }

    // Calculate BM25 scores
    const docScores: Map<string, number> = new Map();
    const k1 = 1.5;
    const b = 0.75;

    // Get total document count
    const totalDocsResult = await this.db!.executeSql(
      'SELECT COUNT(*) as count FROM documents WHERE kb_id = ?',
      [kbId]
    );
    const N = totalDocsResult[0].rows.item(0).count;

    // Get average document length
    const avgLenResult = await this.db!.executeSql(
      'SELECT AVG(word_count) as avg FROM documents WHERE kb_id = ?',
      [kbId]
    );
    const avgdl = avgLenResult[0].rows.item(0).avg || 500;

    // Calculate scores for each document
    for (const [term, docFreqs] of termDFs) {
      const df = docFreqs.length;
      const idf = Math.log((N - df + 0.5) / (df + 0.5) + 1);

      for (const { doc_id, freq } of docFreqs) {
        // Get document length
        const docResult = await this.db!.executeSql(
          'SELECT word_count FROM documents WHERE id = ?',
          [doc_id]
        );
        
        if (docResult[0].rows.length > 0) {
          const dl = docResult[0].rows.item(0).word_count;
          const score = idf * ((freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (dl / avgdl))));
          
          docScores.set(doc_id, (docScores.get(doc_id) || 0) + score);
        }
      }
    }

    // Sort by score and get top results
    const sortedDocs = Array.from(docScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    // Fetch full document objects
    const results: { doc: Document; score: number }[] = [];
    
    for (const [docId, score] of sortedDocs) {
      const docResult = await this.db!.executeSql(
        'SELECT * FROM documents WHERE id = ?',
        [docId]
      );

      if (docResult[0].rows.length > 0) {
        results.push({
          doc: docResult[0].rows.item(0),
          score: score,
        });
      }
    }

    return results;
  }

  /**
   * Get neighboring chunks for context expansion
   * @param sourceFile - Source file name (e.g., 'FM21-76_SurvivalManual_djvu.txt')
   * @param baseIndex - Base chunk index
   * @param range - How many chunks on each side (e.g., 1 means ±1)
   * @returns Array of Document objects sorted by chunk_index
   */
  async getNeighborChunks(
    sourceFile: string,
    baseIndex: number,
    range: number
  ): Promise<Document[]> {
    await this.ensureInitialized();

    try {
      const results = await this.db!.executeSql(
        `SELECT * FROM documents 
         WHERE source_file = ?
         AND chunk_index BETWEEN ? AND ?
         ORDER BY chunk_index ASC`,
        [sourceFile, baseIndex - range, baseIndex + range]
      );

      const neighbors: Document[] = [];
      for (let i = 0; i < results[0].rows.length; i++) {
        neighbors.push(results[0].rows.item(i));
      }

      console.log(`[DatabaseService] Found ${neighbors.length} neighbor chunks for ${sourceFile}, index ${baseIndex} (±${range})`);
      return neighbors;
    } catch (error) {
      console.error('[DatabaseService] Error getting neighbor chunks:', error);
      return [];
    }
  }

  /**
   * Get embedding for a document
   */
  async getEmbedding(docId: string): Promise<Float32Array | null> {
    await this.ensureInitialized();

    const results = await this.db!.executeSql(
      'SELECT embedding FROM embeddings WHERE doc_id = ?',
      [docId]
    );

    if (results[0].rows.length === 0) {
      return null;
    }

    const blob = results[0].rows.item(0).embedding;
    // Convert blob to Float32Array
    const buffer = new ArrayBuffer(blob.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < blob.length; i++) {
      view[i] = blob.charCodeAt(i);
    }
    
    return new Float32Array(buffer);
  }

  /**
   * Get embeddings for multiple documents
   */
  async getEmbeddings(docIds: string[]): Promise<Map<string, Float32Array>> {
    await this.ensureInitialized();

    const embeddings: Map<string, Float32Array> = new Map();

    for (const docId of docIds) {
      const embedding = await this.getEmbedding(docId);
      if (embedding) {
        embeddings.set(docId, embedding);
      }
    }

    return embeddings;
  }

  /**
   * Get metadata value
   */
  async getMetadata(key: string): Promise<string | null> {
    await this.ensureInitialized();

    const results = await this.db!.executeSql(
      'SELECT value FROM metadata WHERE key = ?',
      [key]
    );

    if (results[0].rows.length === 0) {
      return null;
    }

    return results[0].rows.item(0).value;
  }

  /**
   * Get embedding for a document
   */
  async getEmbedding(docId: string): Promise<Float32Array | null> {
    await this.ensureInitialized();
    
    try {
      const results = await this.db!.executeSql(
        'SELECT embedding FROM embeddings WHERE doc_id = ?',
        [docId]
      );
      
      if (results[0].rows.length === 0) {
        return null;
      }
      
      const embeddingData = results[0].rows.item(0).embedding;
      
      // Convert blob/string to Float32Array based on storage format
      if (embeddingData instanceof ArrayBuffer || ArrayBuffer.isView(embeddingData)) {
        return new Float32Array(embeddingData);
      } else if (typeof embeddingData === 'string') {
        // If stored as JSON string
        const parsed = JSON.parse(embeddingData);
        return new Float32Array(parsed);
      }
      
      return null;
    } catch (error) {
      console.error('[DatabaseService] Error getting embedding:', error);
      return null;
    }
  }

  /**
   * Generate simple embedding for query (hash-based)
   * Note: This is a lightweight placeholder. In production, use a proper embedding model.
   */
  generateQueryEmbedding(query: string): Float32Array {
    const embedding = new Float32Array(384).fill(0);
    const tokens = query.toLowerCase().split(/\s+/);
    
    tokens.forEach((token, idx) => {
      for (let i = 0; i < token.length; i++) {
        const charCode = token.charCodeAt(i);
        const pos = (charCode + idx * 13) % 384;
        embedding[pos] += 0.1;
      }
    });
    
    // Normalize
    let norm = 0;
    for (let i = 0; i < 384; i++) {
      norm += embedding[i] * embedding[i];
    }
    norm = Math.sqrt(norm);
    
    if (norm > 0) {
      for (let i = 0; i < 384; i++) {
        embedding[i] /= norm;
      }
    }
    
    return embedding;
  }

  /**
   * Compute cosine similarity between two embeddings
   */
  cosineSimilarity(a: Float32Array, b: Float32Array): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Rerank BM25 results with semantic similarity for hybrid search
   */
  async rerankWithSemanticSimilarity(
    query: string,
    bm25Results: Array<{doc: Document; score: number}>
  ): Promise<Array<{doc: Document; score: number; semanticScore: number}>> {
    console.log('[DatabaseService] 🔄 Reranking with semantic similarity...');
    const queryEmbedding = this.generateQueryEmbedding(query);
    const reranked = [];
    
    for (const result of bm25Results) {
      const docEmbedding = await this.getEmbedding(result.doc.id);
      
      if (docEmbedding) {
        const semanticScore = this.cosineSimilarity(queryEmbedding, docEmbedding);
        reranked.push({
          ...result,
          semanticScore,
        });
        console.log(`[DatabaseService]   Chunk ${result.doc.chunk_index}: BM25=${result.score.toFixed(3)}, Semantic=${semanticScore.toFixed(3)}`);
      } else {
        reranked.push({
          ...result,
          semanticScore: 0,
        });
      }
    }
    
    console.log('[DatabaseService] ✅ Semantic reranking complete');
    return reranked;
  }

  /**
   * Get database statistics
   */
  async getStats(): Promise<{
    totalDocuments: number;
    totalEmbeddings: number;
    totalIndexTerms: number;
    kbCount: number;
  }> {
    await this.ensureInitialized();

    const docsResult = await this.db!.executeSql('SELECT COUNT(*) as count FROM documents', []);
    const embResult = await this.db!.executeSql('SELECT COUNT(*) as count FROM embeddings', []);
    const indexResult = await this.db!.executeSql('SELECT COUNT(*) as count FROM bm25_index', []);
    const kbResult = await this.db!.executeSql('SELECT COUNT(*) as count FROM knowledge_bases', []);

    return {
      totalDocuments: docsResult[0].rows.item(0).count,
      totalEmbeddings: embResult[0].rows.item(0).count,
      totalIndexTerms: indexResult[0].rows.item(0).count,
      kbCount: kbResult[0].rows.item(0).count,
    };
  }

  /**
   * Ensure database is initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }
}

export default new DatabaseService();


