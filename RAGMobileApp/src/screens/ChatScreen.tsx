import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  Alert,
  TouchableOpacity,
  Animated,
} from 'react-native';
import {
  TextInput,
  IconButton,
  FAB,
  Surface,
  Chip,
  ActivityIndicator,
} from 'react-native-paper';
import BottomSheet from '@gorhom/bottom-sheet';
import {observer} from 'mobx-react';
import {modelStore, ragStore, chatSessionStore, uiStore} from '../store';
import {useChatSession} from '../hooks/useChatSession';
import {SourceList} from '../components/SourceList';
import {SourceModal} from '../components/SourceModal';
import {ChatMessage, RetrievedDocument} from '../types';

const USER = {id: 'user', name: 'You'};
const ASSISTANT = {id: 'assistant', name: 'Assistant'};

// Animated loading dots component
const LoadingDots = () => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createAnimation = (animValue: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animValue, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(animValue, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const anim1 = createAnimation(dot1, 0);
    const anim2 = createAnimation(dot2, 150);
    const anim3 = createAnimation(dot3, 300);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, []);

  const animatedStyle = (animValue: Animated.Value) => ({
    opacity: animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    }),
    transform: [
      {
        scale: animValue.interpolate({
          inputRange: [0, 1],
          outputRange: [0.8, 1.2],
        }),
      },
    ],
  });

  return (
    <View style={styles.loadingDotsContainer}>
      <Animated.View style={[styles.loadingDot, animatedStyle(dot1)]} />
      <Animated.View style={[styles.loadingDot, animatedStyle(dot2)]} />
      <Animated.View style={[styles.loadingDot, animatedStyle(dot3)]} />
    </View>
  );
};

const ChatBubble = ({
  message,
  onSourceTap,
}: {
  message: ChatMessage;
  onSourceTap: (source: RetrievedDocument, index: number) => void;
}) => {
  const isUser = message.role === 'user';
  const isGenerating = !message.content || message.content.length === 0;

  return (
    <View
      style={[
        styles.messageContainer,
        isUser ? styles.userMessage : styles.assistantMessage,
      ]}>
      <Surface
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.assistantBubble,
        ]}
        elevation={1}>
        {isGenerating ? (
          <LoadingDots />
        ) : (
          <Text style={styles.messageText}>{message.content}</Text>
        )}
        {message.metadata?.retrievedDocuments && message.metadata.retrievedDocuments.length > 0 && (
          <SourceList
            sources={message.metadata.retrievedDocuments}
            onSourceTap={onSourceTap}
          />
        )}
        {message.metadata?.ragFailed && (
          <View style={styles.sourcesContainer}>
            <Text style={styles.warningText}>
              ⚠️ Knowledge base unavailable - using model knowledge only
            </Text>
          </View>
        )}
        {message.metadata?.tokensPerSecond && (
          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              {message.metadata.totalTokens} tokens • {message.metadata.tokensPerSecond.toFixed(1)} tok/s
            </Text>
          </View>
        )}
      </Surface>
    </View>
  );
};

const ChatScreen = observer(() => {
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSource, setSelectedSource] = useState<{source: RetrievedDocument; index: number} | null>(null);
  const bottomSheetRef = useRef<BottomSheet>(null);

  const {handleSendMessage, handleStop} = useChatSession(USER, ASSISTANT);

  const handleSourceTap = useCallback((source: RetrievedDocument, index: number) => {
    setSelectedSource({source, index});
    bottomSheetRef.current?.snapToIndex(0);
  }, []);

  // Load or create session on mount
  useEffect(() => {
    const initSession = async () => {
      if (chatSessionStore.sessions.length === 0) {
        await chatSessionStore.createSession('New Chat', true);
      } else if (!chatSessionStore.activeSessionId) {
        chatSessionStore.setActiveSession(chatSessionStore.sessions[0].id);
      }

      if (chatSessionStore.activeSessionId) {
        await loadMessages();
      }
    };

    initSession();
  }, []);

  // Load messages when active session changes
  useEffect(() => {
    if (chatSessionStore.activeSessionId) {
      loadMessages();
    }
  }, [chatSessionStore.activeSessionId]);

  // Auto-reload messages while streaming (every 500ms)
  useEffect(() => {
    if (!modelStore.isStreaming) return;
    
    const interval = setInterval(() => {
      loadMessages();
    }, 500); // Refresh every 500ms during streaming
    
    return () => clearInterval(interval);
  }, [modelStore.isStreaming]);

  const loadMessages = async () => {
    if (!chatSessionStore.activeSessionId) return;
    const msgs = await chatSessionStore.getMessages(
      chatSessionStore.activeSessionId,
    );
    setMessages(msgs);
  };

  const onSend = useCallback(async () => {
    console.log('🎯 onSend called with inputText:', inputText);
    
    if (!inputText.trim()) {
      console.log('⚠️ Empty input, ignoring');
      return;
    }
    
    if (!modelStore.context) {
      console.error('❌ No model context available');
      Alert.alert('No Model Loaded', 'Please go to Models screen to download and load a model first');
      uiStore.setError('Please load a model first', 'Go to Models screen to download and load a model');
      return;
    }

    console.log('✅ Model context exists, proceeding with message send');
    const text = inputText.trim();
    setInputText('');
    
    console.log('📊 Setting loading state to true');
    setIsLoading(true);

    try {
      console.log('🚀 Calling handleSendMessage...');
      await handleSendMessage(text);
      console.log('✅ handleSendMessage completed');
      // Messages will be auto-reloaded by streaming interval and final reload
      await loadMessages(); // Final reload to get complete message with metadata
      console.log('✅ Messages reloaded successfully');
    } catch (error: any) {
      console.error('❌ Error in onSend:', error);
      console.error('❌ Error details:', error?.message, error?.stack);
      const errorMessage = error?.message || String(error) || 'Unknown error occurred';
      Alert.alert('Error', `Failed to send message: ${errorMessage}`);
      uiStore.setError('Failed to send message', errorMessage);
    } finally {
      console.log('📊 Setting loading state to false');
      setIsLoading(false);
    }
  }, [inputText, handleSendMessage]);

  const onStop = useCallback(async () => {
    await handleStop();
    setIsLoading(false);
  }, [handleStop]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}>
      {/* Status Bar */}
      <View style={styles.statusBar}>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>Model</Text>
          <Text style={styles.statusValue}>
            {modelStore.activeModel?.name || 'No model loaded'}
          </Text>
        </View>
        
        <View style={styles.statusDivider} />
        
        <TouchableOpacity 
          style={styles.statusItem}
          onPress={() => ragStore.toggleEnabled()}
          activeOpacity={0.7}>
          <Text style={styles.statusLabel}>RAG</Text>
          <View style={styles.ragStatus}>
            <View style={[
              styles.ragIndicator,
              ragStore.settings.enabled && ragStore.isDbInitialized 
                ? styles.ragIndicatorOn 
                : styles.ragIndicatorOff
            ]} />
            <Text style={[
              styles.statusValue,
              ragStore.settings.enabled && ragStore.isDbInitialized 
                ? styles.ragValueOn 
                : styles.ragValueOff
            ]}>
              {!ragStore.isDbInitialized && ragStore.settings.enabled
                ? 'Unavailable'
                : ragStore.settings.enabled
                ? 'Enabled'
                : 'Disabled'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        data={messages}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <ChatBubble 
            message={item} 
            onSourceTap={handleSourceTap}
          />
        )}
        contentContainerStyle={styles.messagesList}
        inverted={false}
        removeClippedSubviews={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              Start a conversation! {'\n\n'}
              {modelStore.context ? '✓ Model loaded' : '⚠️ Load a model first'} {'\n'}
              {ragStore.isDbInitialized 
                ? '✓ RAG enabled' 
                : ragStore.dbError 
                ? '⚠️ RAG unavailable (will use LLM only)'
                : '⚠️ RAG initializing...'}
            </Text>
          </View>
        }
      />

      {/* Retrieved Documents Info */}
      {ragStore.lastRetrievedDocuments && ragStore.lastRetrievedDocuments.length > 0 && (
        <Surface style={styles.articlesInfo} elevation={1}>
          <Text style={styles.articlesInfoText}>
            📚 Using {ragStore.lastRetrievedDocuments.length} survival manual chunks
          </Text>
        </Surface>
      )}

      {/* Pipeline Progress Indicator - Clean, minimal */}
      {ragStore.pipelineStep && ragStore.isRetrieving && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            {ragStore.pipelineStep.replace(/🔍|💡|📚|🤖|✅|❌/g, '').trim()}
          </Text>
          
          {/* Retrieval Progress Bar */}
          {ragStore.retrievalProgress > 0 && ragStore.retrievalProgress < 100 && (
            <View style={styles.progressBarContainer}>
              <View 
                style={[
                  styles.progressBar, 
                  {width: `${ragStore.retrievalProgress}%`}
                ]} 
              />
            </View>
          )}
          
          {/* Scoring Progress Counter */}
          {ragStore.scoringProgress.total > 0 && (
            <Text style={styles.scoringText}>
              {ragStore.scoringProgress.completed}/{ragStore.scoringProgress.total}
            </Text>
          )}
        </View>
      )}

      {/* Input */}
      <Surface style={styles.inputContainer} elevation={4}>
        <TextInput
          mode="outlined"
          placeholder="Ask anything..."
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={onSend}
          multiline
          maxLength={500}
          style={styles.input}
          right={
            isLoading ? (
              <TextInput.Icon
                icon={() => <ActivityIndicator size="small" />}
                onPress={onStop}
              />
            ) : (
              <TextInput.Icon
                icon="send"
                onPress={onSend}
                disabled={!inputText.trim() || !modelStore.context}
              />
            )
          }
        />
      </Surface>

      {/* FAB for model selection */}
      {!modelStore.context && (
        <FAB
          icon="robot"
          style={styles.fab}
          onPress={() => uiStore.setError('Load a model', 'Go to Models screen to download and load a model')}
          label="Load Model"
        />
      )}

      {/* Source Detail Modal */}
      <SourceModal
        bottomSheetRef={bottomSheetRef}
        selectedSource={selectedSource?.source || null}
        sourceIndex={selectedSource?.index || 0}
        onClose={() => {
          bottomSheetRef.current?.close();
          setSelectedSource(null);
        }}
      />
    </KeyboardAvoidingView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  statusBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    alignItems: 'center',
  },
  statusItem: {
    flex: 1,
    gap: 4,
  },
  statusLabel: {
    fontSize: 11,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusValue: {
    fontSize: 14,
    color: '#e0e0e0',
    fontWeight: '500',
  },
  statusDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#2a2a2a',
    marginHorizontal: 12,
  },
  ragStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ragIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ragIndicatorOn: {
    backgroundColor: '#4CAF50',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  ragIndicatorOff: {
    backgroundColor: '#666',
  },
  ragValueOn: {
    color: '#4CAF50',
  },
  ragValueOff: {
    color: '#999',
  },
  loadingDotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#888',
  },
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
  messageContainer: {
    marginVertical: 4,
    maxWidth: '80%',
  },
  userMessage: {
    alignSelf: 'flex-end',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
  },
  bubble: {
    padding: 12,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: '#D97633',
  },
  assistantBubble: {
    backgroundColor: '#1E1E1E',
  },
  messageText: {
    fontSize: 16,
    color: '#E0E0E0',
    lineHeight: 24,
  },
  sourcesContainer: {
    marginTop: 12,
    gap: 8,
  },
  sourcesHeaderText: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  sourceCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    overflow: 'hidden',
  },
  sourceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    gap: 12,
  },
  sourceNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceNumberText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
  },
  sourceInfo: {
    flex: 1,
  },
  sourceTitle: {
    fontSize: 13,
    color: '#e0e0e0',
    fontWeight: '600',
    marginBottom: 4,
  },
  sourceMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  sourceMeta: {
    fontSize: 11,
    color: '#999',
  },
  sourceDivider: {
    fontSize: 11,
    color: '#666',
  },
  contextBadge: {
    fontSize: 10,
    color: '#FFC107',
    backgroundColor: '#3a3000',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  relevanceBadge: {
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  expandIcon: {
    fontSize: 18,
    color: '#666',
    fontWeight: '300',
  },
  sourceContent: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    padding: 12,
    backgroundColor: '#141414',
  },
  sourceContentScroll: {
    maxHeight: 300,
  },
  sourceContentText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#ccc',
  },
  sourceFooter: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  sourceStats: {
    fontSize: 10,
    color: '#666',
  },
  relevanceScore: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  highRelevance: {
    color: '#4CAF50',
    backgroundColor: '#1b3a1b',
  },
  mediumRelevance: {
    color: '#FFC107',
    backgroundColor: '#3a3000',
  },
  lowRelevance: {
    color: '#FF5722',
    backgroundColor: '#3a1a1a',
  },
  progressContainer: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  progressText: {
    fontSize: 13,
    color: '#bbb',
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 3,
    backgroundColor: '#333',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  scoringText: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  sourcesText: {
    fontSize: 11,
    color: '#4CAF50',
    fontStyle: 'italic',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 11,
    color: '#FF9800',
    fontStyle: 'italic',
  },
  statsContainer: {
    marginTop: 4,
  },
  statsText: {
    fontSize: 10,
    color: '#666666',
    textAlign: 'right',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#999999',
    textAlign: 'center',
    lineHeight: 24,
  },
  articlesInfo: {
    padding: 8,
    backgroundColor: '#1E1E1E',
  },
  articlesInfoText: {
    fontSize: 14,
    color: '#D97633',
    textAlign: 'center',
  },
  inputContainer: {
    padding: 8,
    backgroundColor: '#121212',
  },
  input: {
    backgroundColor: '#1E1E1E',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 80,
  },
});

export default ChatScreen;

