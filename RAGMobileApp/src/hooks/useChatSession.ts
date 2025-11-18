import {useCallback, useRef} from 'react';
import {modelStore, ragStore, chatSessionStore} from '../store';
import {User} from '../types';

/**
 * Chat Session Hook
 * 
 * Handles chat logic including:
 * - Sending messages
 * - RAG retrieval
 * - LLM completion with streaming
 */

export const useChatSession = (user: User, assistant: User) => {
  const currentMessageIdRef = useRef<string | null>(null);

  /**
   * Handle sending a message
   */
  const handleSendMessage = useCallback(
    async (text: string) => {
      console.log('🚀 handleSendMessage called with text:', text);
      
      const sessionId = chatSessionStore.activeSessionId;
      console.log('📝 Active session ID:', sessionId);
      if (!sessionId) {
        console.error('❌ No active session found');
        throw new Error('No active session');
      }

      const context = modelStore.context;
      console.log('🤖 Model context:', context ? 'EXISTS' : 'NULL');
      console.log('🤖 Model context type:', typeof context);
      if (!context) {
        console.error('❌ No model loaded - context is null');
        throw new Error('No model loaded');
      }

      try {
        console.log('✅ Starting message processing...');
        // Add user message
        console.log('💾 Adding user message to database...');
        await chatSessionStore.addMessage(sessionId, 'user', text);
        console.log('✅ User message added');

        // Retrieve relevant documents if RAG is enabled
        let ragContext = '';
        let retrievedDocuments = [];
        let ragFailed = false;
        let pipelineStats: any = {};
        
        if (ragStore.settings.enabled) {
          console.log('🔍 RAG is enabled, retrieving documents...');
          try {
            // Use advanced pipeline if query expansion or LLM reranking is enabled
            const useAdvanced = ragStore.settings.useQueryExpansion || ragStore.settings.useLLMReranking;
            
            if (useAdvanced) {
              console.log('🚀 Using advanced RAG pipeline (expansion/reranking)...');
              const result = await ragStore.retrieveDocumentsAdvanced(text, context);
              retrievedDocuments = result.documents;
              pipelineStats = result.stats;
              console.log(`📚 Advanced pipeline retrieved ${result.documents.length} documents`);
            } else {
              console.log('🔍 Using standard RAG retrieval...');
              const results = await ragStore.retrieveDocuments(text);
              retrievedDocuments = results;
              console.log(`📚 Retrieved ${results.length} documents`);
            }
            
            if (retrievedDocuments.length > 0) {
              ragContext = ragStore.formatContext(retrievedDocuments);
              console.log(`✅ Using ${retrievedDocuments.length} documents for context (${ragContext.length} chars)`);
            } else {
              console.log('⚠️ No documents found, continuing without RAG');
            }
          } catch (ragError: any) {
            console.warn('⚠️ RAG retrieval failed, continuing with pure LLM:', ragError);
            console.warn('⚠️ RAG error details:', ragError?.message || String(ragError));
            ragFailed = true;
            // Continue without RAG context - don't throw
          }
        } else {
          console.log('⚠️ RAG is disabled');
        }

        // Create assistant message (will be updated as tokens stream in)
        console.log('💾 Creating empty assistant message...');
        const metadata: any = {};
        
        if (retrievedDocuments.length > 0) {
          metadata.retrievedDocuments = retrievedDocuments;
        }
        
        if (pipelineStats && Object.keys(pipelineStats).length > 0) {
          metadata.pipelineStats = pipelineStats;
          metadata.expandedQueries = pipelineStats.expandedQueries;
          metadata.llmRelevanceScores = pipelineStats.llmRelevanceScores;
        }
        
        if (ragFailed) {
          metadata.ragFailed = true;
          metadata.fallbackMode = 'pure_llm';
        }
        
        const assistantMessageId = await chatSessionStore.addMessage(
          sessionId,
          'assistant',
          '',
          metadata,
        );
        console.log('✅ Assistant message created with ID:', assistantMessageId);

        currentMessageIdRef.current = assistantMessageId;

        // Prepare messages for LLM
        console.log('📝 Preparing messages for LLM...');
        const previousMessages = await chatSessionStore.getMessages(sessionId);
        console.log(`📚 Found ${previousMessages.length} previous messages`);
        
        const messages = previousMessages
          .filter(m => m.id !== assistantMessageId) // Exclude the empty assistant message
          .slice(-10) // Keep last 10 messages for context
          .map(m => ({
            role: m.role,
            content: m.content,
          }));
        console.log(`📝 Prepared ${messages.length} messages for context`);

        // Add RAG context if available, or fallback system prompt
        if (ragContext) {
          messages.unshift({
            role: 'system' as const,
            content: ragContext,
          });
          console.log('✅ Added RAG context as system message');
        } else if (ragStore.settings.enabled && ragFailed) {
          // RAG was enabled but failed - add fallback system prompt
          messages.unshift({
            role: 'system' as const,
            content: 'You are a helpful survival skills assistant. Answer questions based on your training knowledge. The knowledge base is temporarily unavailable.',
          });
          console.log('⚠️ Added fallback system prompt (RAG failed)');
        } else if (!ragStore.settings.enabled) {
          // RAG disabled - add standard system prompt
          messages.unshift({
            role: 'system' as const,
            content: 'You are a helpful survival skills assistant. Use your knowledge to give accurate, practical answers about survival, first aid, food preservation, and tactical skills.',
          });
          console.log('✅ Added standard system prompt (RAG disabled)');
        }

        // Add current user message
        messages.push({
          role: 'user' as const,
          content: text,
        });
        console.log(`📝 Final message array has ${messages.length} messages`);

        // Stream completion
        let fullResponse = '';
        const startTime = Date.now();
        let tokenCount = 0;
        let updateCounter = 0;

        console.log('🎬 Setting streaming state to true...');
        modelStore.setIsStreaming(true);

        console.log('🚀 Calling context.completion with params:', {
          messageCount: messages.length,
          temperature: modelStore.defaultCompletionParams.temperature,
          top_p: modelStore.defaultCompletionParams.top_p,
          top_k: modelStore.defaultCompletionParams.top_k,
          n_predict: modelStore.defaultCompletionParams.max_tokens,
        });

        const result = await context.completion(
          {
            messages,
            temperature: modelStore.defaultCompletionParams.temperature,
            top_p: modelStore.defaultCompletionParams.top_p,
            top_k: modelStore.defaultCompletionParams.top_k,
            n_predict: modelStore.defaultCompletionParams.max_tokens,
            stop: modelStore.defaultCompletionParams.stop,
          },
          data => {
            if (data.token && currentMessageIdRef.current) {
              fullResponse += data.token;
              tokenCount++;
              updateCounter++;

              // Batch updates: update every 3 tokens for better performance
              if (updateCounter % 3 === 0 || data.token.includes('\n')) {
                console.log('🔄 Streaming update:', tokenCount, 'tokens');
                chatSessionStore.updateMessage(
                  currentMessageIdRef.current,
                  fullResponse,
                );
              }
            }
          },
        );

        console.log('✅ Completion finished, result:', result);
        modelStore.setIsStreaming(false);

        const duration = (Date.now() - startTime) / 1000;
        const tokensPerSecond = tokenCount / duration;

        console.log(
          `Completion finished: ${tokenCount} tokens in ${duration.toFixed(2)}s (${tokensPerSecond.toFixed(2)} tokens/s)`,
        );

        // Verify citations if RAG was used
        if (retrievedDocuments.length > 0) {
          const hasCitations = /\[Source #\d+\]/.test(fullResponse);
          
          if (!hasCitations) {
            console.warn('⚠️ LLM response missing citations! Adding source list...');
            // Append source list if LLM didn't cite properly
            fullResponse += '\n\nSources: ';
            retrievedDocuments.forEach((doc, idx) => {
              fullResponse += `[${idx + 1}] ${doc.doc.title} Chunk ${doc.doc.chunk_index}`;
              if (idx < retrievedDocuments.length - 1) fullResponse += ', ';
            });
          } else {
            const citationCount = (fullResponse.match(/\[Source #\d+\]/g) || []).length;
            console.log(`✅ Found ${citationCount} citations in response`);
          }
        }

        // Final update with complete content and metadata
        if (currentMessageIdRef.current) {
          // Ensure final content is saved
          await chatSessionStore.updateMessage(
            currentMessageIdRef.current,
            fullResponse,
          );
          
          // Update metadata with stats
          const messages = await chatSessionStore.getMessages(sessionId);
          const assistantMessage = messages.find(
            m => m.id === currentMessageIdRef.current,
          );

          if (assistantMessage) {
            const updatedMetadata = {
              ...assistantMessage.metadata,
              tokensPerSecond,
              totalTokens: tokenCount,
              duration,
            };

            await chatSessionStore.updateMessageMetadata(
              currentMessageIdRef.current,
              updatedMetadata,
            );
            console.log('✅ Updated message metadata with stats');
          }
        }

        console.log('🎉 Message processing complete!');
        return fullResponse;
      } catch (error: any) {
        console.error('❌ Error in chat session:', error);
        console.error('❌ Error stack:', error.stack);
        console.error('❌ Error message:', error.message);
        modelStore.setIsStreaming(false);
        throw error;
      } finally {
        console.log('🧹 Cleaning up...');
        currentMessageIdRef.current = null;
      }
    },
    [user, assistant],
  );

  /**
   * Stop current generation
   */
  const handleStop = useCallback(async () => {
    await modelStore.stopCompletion();
  }, []);

  return {
    handleSendMessage,
    handleStop,
  };
};

