import {SearchResult, WikipediaArticle} from '../../types';
import {truncateText} from '../../utils';

/**
 * Context Assembler
 * 
 * Formats retrieved articles into a context string that can be injected
 * into the LLM's system prompt or user message.
 */

const MAX_CONTEXT_LENGTH = 4000; // Maximum characters for context
const MAX_ARTICLE_LENGTH = 1500; // Maximum characters per article

export class ContextAssembler {
  /**
   * Format search results into a context string for the LLM
   */
  formatContext(
    results: SearchResult[],
    query: string,
    includeScores: boolean = false,
  ): string {
    if (results.length === 0) {
      return '';
    }

    let context = `Based on the following information from Wikipedia, please answer the question: "${query}"\n\n`;
    context += `=== REFERENCE INFORMATION ===\n\n`;

    let currentLength = context.length;

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      const article = result.article;

      // Format article section
      let articleSection = this.formatArticle(article, i + 1, includeScores ? result.combinedScore : undefined);

      // Check if adding this article would exceed the max length
      if (currentLength + articleSection.length > MAX_CONTEXT_LENGTH) {
        // Truncate the article to fit
        const remainingSpace = MAX_CONTEXT_LENGTH - currentLength - 50; // Leave some buffer
        if (remainingSpace < 200) {
          // Not enough space for meaningful content
          break;
        }
        articleSection = this.formatArticle(
          {
            ...article,
            content: truncateText(article.content, remainingSpace - 100),
          },
          i + 1,
          includeScores ? result.combinedScore : undefined,
        );
      }

      context += articleSection;
      currentLength += articleSection.length;

      // Add separator between articles
      if (i < results.length - 1) {
        context += '\n---\n\n';
        currentLength += 7;
      }
    }

    context += `\n\n=== END OF REFERENCE INFORMATION ===\n\n`;
    context += `Please use the above information to provide an accurate and informative answer. `;
    context += `If the information doesn't fully answer the question, please indicate what's available and what might be missing.\n\n`;

    return context;
  }

  /**
   * Format a single article
   */
  private formatArticle(
    article: WikipediaArticle,
    index: number,
    relevanceScore?: number,
  ): string {
    let formatted = `[Source ${index}] ${article.title}\n`;
    
    if (relevanceScore !== undefined) {
      formatted += `Relevance: ${(relevanceScore * 100).toFixed(1)}%\n`;
    }
    
    formatted += `\n`;
    
    // Truncate content if needed
    const content = article.content.length > MAX_ARTICLE_LENGTH
      ? truncateText(article.content, MAX_ARTICLE_LENGTH)
      : article.content;
    
    formatted += content;
    formatted += `\n`;

    return formatted;
  }

  /**
   * Format article titles as a simple list (for UI display)
   */
  formatSourcesList(results: SearchResult[]): string {
    if (results.length === 0) {
      return 'No sources used';
    }

    return results
      .map((result, index) => `${index + 1}. ${result.article.title}`)
      .join('\n');
  }

  /**
   * Create a system message with retrieved context
   */
  createSystemMessage(results: SearchResult[], query: string): {role: 'system'; content: string} {
    const context = this.formatContext(results, query, false);
    
    return {
      role: 'system',
      content: `You are a helpful AI assistant with access to Wikipedia articles. ${context}`,
    };
  }

  /**
   * Create a user message with retrieved context
   */
  createUserMessage(results: SearchResult[], query: string): {role: 'user'; content: string} {
    const context = this.formatContext(results, query, false);
    
    return {
      role: 'user',
      content: context + `Question: ${query}`,
    };
  }

  /**
   * Get statistics about the context
   */
  getContextStats(results: SearchResult[]): {
    articleCount: number;
    totalCharacters: number;
    averageRelevance: number;
  } {
    const context = this.formatContext(results, '', false);
    
    return {
      articleCount: results.length,
      totalCharacters: context.length,
      averageRelevance: results.length > 0
        ? results.reduce((sum, r) => sum + r.combinedScore, 0) / results.length
        : 0,
    };
  }
}

export const contextAssembler = new ContextAssembler();

