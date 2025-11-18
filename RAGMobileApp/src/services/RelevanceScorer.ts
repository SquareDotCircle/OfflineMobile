import {LlamaContext} from '@pocketpalai/llama.rn';
import {RetrievedDocument} from '../types';

/**
 * RelevanceScorer - Uses LLM to score chunk relevance to query
 * 
 * Filters out chunks that are only tangentially related or off-topic.
 * Uses fast LLM scoring (low temp, short output) to assess relevance.
 */

export interface ScoredDocument extends RetrievedDocument {
  llmRelevanceScore: number;
  llmReasoning?: string;
}

class RelevanceScorer {
  /**
   * Score a single document's relevance to a query
   */
  private async scoreDocument(
    context: LlamaContext,
    query: string,
    doc: RetrievedDocument
  ): Promise<number> {
    // Create concise prompt for fast scoring
    const chunkPreview = doc.doc.content.substring(0, 400);
    const prompt = `Rate relevance 0-10 for this query:

Query: "${query}"

Chunk: ${doc.doc.title} - Chunk ${doc.doc.chunk_index}
${chunkPreview}${doc.doc.content.length > 400 ? '...' : ''}

Score (0=irrelevant, 10=perfect match):`;

    let response = '';
    
    try {
      await context.completion(
        {
          messages: [{role: 'user' as const, content: prompt}],
          temperature: 0.1, // Very focused
          top_k: 5,
          n_predict: 10, // Just need a number
          stop: ['\n', ' ', '.', ','],
        },
        data => {
          if (data.token) response += data.token;
        }
      );

      // Extract first number from response
      const scoreMatch = response.match(/(\d+)/);
      const score = scoreMatch ? parseInt(scoreMatch[1], 10) : 5;
      const normalizedScore = Math.max(0, Math.min(10, score)) / 10; // Normalize to 0-1

      return normalizedScore;
    } catch (error) {
      console.warn(`[RelevanceScorer] Error scoring chunk ${doc.doc.chunk_index}:`, error);
      return 0.5; // Default medium relevance on error
    }
  }

  /**
   * Score multiple documents with progress logging
   */
  async scoreRelevance(
    context: LlamaContext,
    query: string,
    documents: RetrievedDocument[]
  ): Promise<ScoredDocument[]> {
    console.log(`[RelevanceScorer] Scoring ${documents.length} documents...`);
    const scored: ScoredDocument[] = [];

    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      const llmScore = await this.scoreDocument(context, query, doc);
      
      scored.push({
        ...doc,
        llmRelevanceScore: llmScore,
      });

      if ((i + 1) % 5 === 0 || i === documents.length - 1) {
        console.log(`[RelevanceScorer] Progress: ${i + 1}/${documents.length} scored`);
      }
    }

    // Sort by LLM relevance score
    scored.sort((a, b) => b.llmRelevanceScore - a.llmRelevanceScore);
    
    console.log('[RelevanceScorer] ✅ Scoring complete');
    scored.forEach((s, idx) => {
      if (idx < 5) { // Log top 5
        console.log(`  ${idx + 1}. Chunk ${s.doc.chunk_index} - LLM Score: ${s.llmRelevanceScore.toFixed(2)}`);
      }
    });

    return scored;
  }

  /**
   * Score ALL documents in a SINGLE LLM call (much faster!)
   * Instead of 12 separate calls, one call scores everything
   */
  async batchScoreAllAtOnce(
    context: LlamaContext,
    query: string,
    documents: RetrievedDocument[],
    onProgress?: (progress: {completed: number; total: number; current?: string}) => void
  ): Promise<ScoredDocument[]> {
    console.log(`[RelevanceScorer] 🚀 Scoring ALL ${documents.length} chunks in ONE LLM call...`);
    const startTime = Date.now();
    
    if (onProgress) {
      onProgress({completed: 0, total: documents.length, current: 'Preparing scoring prompt...'});
    }
    
    // Build prompt with all chunks
    let prompt = `Rate the relevance of each chunk to this query on a scale of 0-10:

Query: "${query}"

Chunks to rate:
`;

    documents.forEach((doc, idx) => {
      const preview = doc.doc.content.substring(0, 200);
      prompt += `\n${idx + 1}. ${doc.doc.title} - Chunk ${doc.doc.chunk_index}
${preview}${doc.doc.content.length > 200 ? '...' : ''}
`;
    });

    prompt += `\nProvide scores in format: "1:9, 2:7, 3:5, 4:8, 5:6, ..."
Just the numbers, nothing else.

Scores:`;

    let response = '';
    let lastCount = 0;
    
    try {
      await context.completion(
        {
          messages: [{role: 'user' as const, content: prompt}],
          temperature: 0.2,
          top_k: 20,
          n_predict: 100,
          stop: ['\n\n', 'Note:', 'Explanation:'],
        },
        data => {
          if (data.token) {
            response += data.token;
            
            // Count how many scores we've seen so far (pattern: "1:9, 2:7, ...")
            const matches = Array.from(response.matchAll(/(\d+):(\d+)/g));
            const count = matches.length;
            
            if (onProgress && count > lastCount) {
              onProgress({
                completed: count,
                total: documents.length,
                current: `Scored ${count}/${documents.length} chunks...`
              });
              lastCount = count;
            }
          }
        }
      );

      console.log(`[RelevanceScorer] Raw response:`, response);

      // Parse scores from response (format: "1:9, 2:7, 3:5...")
      const scoreMatches = response.matchAll(/(\d+):(\d+)/g);
      const scoreMap = new Map<number, number>();
      
      for (const match of scoreMatches) {
        const index = parseInt(match[1], 10);
        const score = parseInt(match[2], 10);
        scoreMap.set(index, score);
      }

      // Apply scores to documents
      const scored: ScoredDocument[] = documents.map((doc, idx) => {
        const rawScore = scoreMap.get(idx + 1) || 5; // Default to medium if not found
        const normalizedScore = Math.max(0, Math.min(10, rawScore)) / 10;
        
        return {
          ...doc,
          llmRelevanceScore: normalizedScore,
        };
      });

      // Sort by LLM relevance
      scored.sort((a, b) => b.llmRelevanceScore - a.llmRelevanceScore);
      
      const duration = Date.now() - startTime;
      console.log(`[RelevanceScorer] ✅ Scored ${documents.length} chunks in ONE call (${duration}ms)`);
      console.log(`[RelevanceScorer] Top 5 scores:`, 
        scored.slice(0, 5).map(s => ({
          chunk: s.doc.chunk_index,
          title: s.doc.title,
          score: (s.llmRelevanceScore * 100).toFixed(0) + '%'
        }))
      );

      return scored;
    } catch (error) {
      console.error('[RelevanceScorer] Error in batch scoring:', error);
      // Fallback: assign medium scores
      return documents.map(doc => ({
        ...doc,
        llmRelevanceScore: 0.5,
      }));
    }
  }

  /**
   * Score documents in batches for better performance
   * Processes multiple chunks in parallel batches
   */
  async batchScore(
    context: LlamaContext,
    query: string,
    documents: RetrievedDocument[],
    batchSize: number = 5,
    onProgress?: (progress: {completed: number; total: number; current?: string}) => void
  ): Promise<ScoredDocument[]> {
    // Use the new all-at-once method instead of individual calls
    return this.batchScoreAllAtOnce(context, query, documents, onProgress);
  }

  /**
   * Quick filter: only score if BM25 score is ambiguous
   * Skip scoring for very high confidence matches
   */
  async smartScore(
    context: LlamaContext,
    query: string,
    documents: RetrievedDocument[],
    highConfidenceThreshold: number = 0.8,
    onProgress?: (progress: {completed: number; total: number; current?: string}) => void
  ): Promise<ScoredDocument[]> {
    // Separate high confidence from uncertain
    const highConfidence = documents.filter(d => d.score >= highConfidenceThreshold);
    const uncertain = documents.filter(d => d.score < highConfidenceThreshold);

    console.log(`[RelevanceScorer] Smart scoring: ${highConfidence.length} high confidence, ${uncertain.length} need LLM scoring`);

    // High confidence chunks get automatic high LLM score
    const highConfScored: ScoredDocument[] = highConfidence.map(d => ({
      ...d,
      llmRelevanceScore: 0.9, // Assume high relevance
    }));

    // Only LLM-score the uncertain ones
    const uncertainScored = uncertain.length > 0
      ? await this.batchScore(context, query, uncertain, 5, onProgress)
      : [];

    // Combine and sort
    const allScored = [...highConfScored, ...uncertainScored];
    allScored.sort((a, b) => b.llmRelevanceScore - a.llmRelevanceScore);

    return allScored;
  }
}

export const relevanceScorer = new RelevanceScorer();
