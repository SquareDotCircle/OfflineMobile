import {LlamaContext} from '@pocketpalai/llama.rn';

/**
 * QueryExpander - Generates alternate search queries using LLM
 * 
 * Takes a user query and generates multiple variants to improve retrieval coverage.
 * For example: "food preservation" → ["canning methods", "safe food storage", "preserving vegetables"]
 */

export interface ExpandedQuery {
  original: string;
  variants: string[];
  generationTime: number;
}

class QueryExpander {
  /**
   * Expand a query into multiple search variants
   * @param context - LlamaContext for generation
   * @param originalQuery - User's original query
   * @param variantCount - Number of variants to generate (default: 3)
   */
  async expandQuery(
    context: LlamaContext,
    originalQuery: string,
    variantCount: number = 3,
    onProgress?: (variant: string) => void
  ): Promise<ExpandedQuery> {
    const startTime = Date.now();
    
    console.log(`[QueryExpander] Expanding query: "${originalQuery}"`);
    console.log(`[QueryExpander] Generating ${variantCount} variants...`);
    
    if (onProgress) {
      onProgress('🔍 Analyzing your question...');
    }

    const prompt = `Given this search query about survival skills, generate ${variantCount} alternative ways to search for the same information.

Original query: "${originalQuery}"

Generate ${variantCount} alternative search queries that:
- Focus on different aspects (procedures, safety, equipment, symptoms)
- Use different terminology
- Are concise (5-10 words each)
- Target survival manual content

Format: List only the queries, one per line, numbered.

Alternative queries:`;

    let response = '';
    let currentVariant = '';
    
    try {
      const result = await context.completion(
        {
          messages: [{role: 'user' as const, content: prompt}],
          temperature: 0.4, // Some creativity but mostly focused
          top_k: 30,
          n_predict: 200,
          stop: ['\n\n', 'Original:', 'Note:'],
        },
        data => {
          if (data.token) {
            response += data.token;
            currentVariant += data.token;
            
            // Detect when a variant is complete (newline)
            if (data.token.includes('\n')) {
              const cleaned = currentVariant.trim().replace(/^[\d\.\-\*\)]\s*/, '');
              if (cleaned.length > 5 && onProgress) {
                onProgress(`💡 "${cleaned}"`);
              }
              currentVariant = '';
            }
          }
        }
      );

      console.log(`[QueryExpander] Raw LLM response:`, response);

      // Parse variants from response
      const variants = response
        .split('\n')
        .map(line => line.trim())
        .map(line => line.replace(/^[\d\.\-\*\)]\s*/, '')) // Remove numbering
        .filter(line => line.length >= 5 && line.length <= 100) // Reasonable length
        .filter(line => !line.toLowerCase().includes('query')) // Remove meta text
        .slice(0, variantCount);

      console.log(`[QueryExpander] Parsed ${variants.length} variants:`, variants);

      // Always include original query first
      const allVariants = [originalQuery, ...variants];

      const generationTime = Date.now() - startTime;
      console.log(`[QueryExpander] ✅ Query expansion completed in ${generationTime}ms`);

      return {
        original: originalQuery,
        variants: allVariants,
        generationTime,
      };
    } catch (error) {
      console.error('[QueryExpander] Error during query expansion:', error);
      // Fallback to original query only
      return {
        original: originalQuery,
        variants: [originalQuery],
        generationTime: Date.now() - startTime,
      };
    }
  }
}

export const queryExpander = new QueryExpander();
