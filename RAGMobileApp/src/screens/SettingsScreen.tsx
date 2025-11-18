import React from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {
  List,
  Switch,
  Divider,
  Text,
  Surface,
  Button,
  TextInput,
} from 'react-native-paper';
import {observer} from 'mobx-react';
import {ragStore, modelStore, chatSessionStore} from '../store';

const SettingsScreen = observer(() => {
  const handleResetRAGSettings = () => {
    Alert.alert(
      'Reset RAG Settings',
      'Reset all RAG settings to default values?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Reset',
          onPress: () => {
            ragStore.resetSettings();
            Alert.alert('Success', 'RAG settings reset to defaults');
          },
        },
      ],
    );
  };

  const handleClearChatHistory = () => {
    Alert.alert(
      'Clear Chat History',
      'Delete all chat sessions and messages?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await chatSessionStore.clearAllSessions();
            Alert.alert('Success', 'Chat history cleared');
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* RAG Settings */}
      <Surface style={styles.section} elevation={1}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          RAG Settings
        </Text>

        <List.Item
          title="Enable RAG"
          description="Use Wikipedia articles for context"
          right={() => (
            <Switch
              value={ragStore.settings.enabled}
              onValueChange={() => ragStore.toggleEnabled()}
            />
          )}
        />

        <Divider />

        <View style={styles.setting}>
          <Text variant="bodyMedium">Top K Articles: {ragStore.settings.topK}</Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Number of articles to retrieve
          </Text>
        </View>

        <Divider />

        <View style={styles.setting}>
          <Text variant="bodyMedium">
            BM25 Weight: {ragStore.settings.bm25Weight.toFixed(2)}
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Keyword search importance (0-1)
          </Text>
        </View>

        <Divider />

        <View style={styles.setting}>
          <Text variant="bodyMedium">
            Semantic Weight: {ragStore.settings.semanticWeight.toFixed(2)}
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Semantic similarity importance (0-1)
          </Text>
        </View>

        <Divider />

        <View style={styles.setting}>
          <Text variant="bodyMedium">
            Min Relevance: {ragStore.settings.minRelevanceThreshold.toFixed(2)}
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Minimum relevance threshold (0-1)
          </Text>
        </View>

        <Button
          mode="outlined"
          onPress={handleResetRAGSettings}
          style={styles.button}>
          Reset to Defaults
        </Button>
      </Surface>

      {/* Model Settings */}
      <Surface style={styles.section} elevation={1}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Model Settings
        </Text>

        <View style={styles.setting}>
          <Text variant="bodyMedium">
            Temperature: {modelStore.defaultCompletionParams.temperature}
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Randomness (0.0 = deterministic, 1.0 = creative)
          </Text>
        </View>

        <Divider />

        <View style={styles.setting}>
          <Text variant="bodyMedium">
            Top P: {modelStore.defaultCompletionParams.top_p}
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Nucleus sampling threshold
          </Text>
        </View>

        <Divider />

        <View style={styles.setting}>
          <Text variant="bodyMedium">
            Max Tokens: {modelStore.defaultCompletionParams.max_tokens}
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Maximum response length
          </Text>
        </View>
      </Surface>

      {/* Database Info */}
      <Surface style={styles.section} elevation={1}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Database Info
        </Text>

        <List.Item
          title="Wikipedia Database"
          description={
            ragStore.isDbInitialized
              ? '✓ Initialized and ready'
              : '⚠️ Not initialized'
          }
          left={props => (
            <List.Icon
              {...props}
              icon="database"
              color={ragStore.isDbInitialized ? '#D97633' : '#FF9800'}
            />
          )}
        />

        {ragStore.retrievalStats && (
          <>
            <Divider />
            <View style={styles.setting}>
              <Text variant="bodyMedium">Last Retrieval</Text>
              <Text variant="bodySmall" style={styles.settingDescription}>
                Query: {ragStore.retrievalStats.query}
              </Text>
              <Text variant="bodySmall" style={styles.settingDescription}>
                Articles: {ragStore.retrievalStats.count}
              </Text>
              <Text variant="bodySmall" style={styles.settingDescription}>
                Avg Relevance: {(ragStore.retrievalStats.averageRelevance * 100).toFixed(1)}%
              </Text>
            </View>
          </>
        )}
      </Surface>

      {/* Data Management */}
      <Surface style={styles.section} elevation={1}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Data Management
        </Text>

        <Button
          mode="outlined"
          onPress={handleClearChatHistory}
          style={styles.button}
          textColor="#F44336">
          Clear Chat History
        </Button>
      </Surface>

      {/* About */}
      <Surface style={styles.section} elevation={1}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          About
        </Text>

        <View style={styles.setting}>
          <Text variant="bodyMedium">RAG Mobile App</Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            Version 1.0.0
          </Text>
          <Text variant="bodySmall" style={styles.settingDescription}>
            On-device LLM with Wikipedia RAG
          </Text>
        </View>
      </Surface>

      <View style={styles.spacer} />
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  section: {
    margin: 8,
    padding: 16,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
    color: '#D97633',
  },
  setting: {
    paddingVertical: 12,
  },
  settingDescription: {
    marginTop: 4,
    color: '#999999',
  },
  button: {
    marginTop: 16,
  },
  spacer: {
    height: 32,
  },
});

export default SettingsScreen;

