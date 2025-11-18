import React, {useState} from 'react';
import {View, StyleSheet, FlatList, Alert} from 'react-native';
import {
  List,
  Button,
  ProgressBar,
  Divider,
  Text,
  Surface,
  IconButton,
} from 'react-native-paper';
import {observer} from 'mobx-react';
import {modelStore, uiStore} from '../store';
import {formatBytes} from '../utils';

const ModelItem = observer(({model}: {model: any}) => {
  const [isOperating, setIsOperating] = useState(false);

  const handleDownload = async () => {
    setIsOperating(true);
    try {
      await modelStore.downloadModel(model.id);
    } catch (error: any) {
      uiStore.setError('Download failed', error.message);
    } finally {
      setIsOperating(false);
    }
  };

  const handleLoad = async () => {
    setIsOperating(true);
    uiStore.setLoading(true, 'Loading model...');
    try {
      await modelStore.loadModel(model.id);
      Alert.alert('Success', 'Model loaded successfully!');
    } catch (error: any) {
      uiStore.setError('Failed to load model', error.message);
    } finally {
      setIsOperating(false);
      uiStore.setLoading(false);
    }
  };

  const handleUnload = async () => {
    setIsOperating(true);
    try {
      await modelStore.unloadModel();
    } catch (error: any) {
      uiStore.setError('Failed to unload model', error.message);
    } finally {
      setIsOperating(false);
    }
  };

  const handleDelete = async () => {
    Alert.alert(
      'Delete Model',
      `Are you sure you want to delete ${model.name}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setIsOperating(true);
            try {
              await modelStore.deleteModel(model.id);
            } catch (error: any) {
              uiStore.setError('Failed to delete model', error.message);
            } finally {
              setIsOperating(false);
            }
          },
        },
      ],
    );
  };

  const isActive = modelStore.activeModelId === model.id;

  return (
    <Surface style={styles.modelItem} elevation={1}>
      <List.Item
        title={model.name}
        description={model.description || `${formatBytes(model.size)} • ${model.filename}`}
        left={props => (
          <List.Icon
            {...props}
            icon={
              model.isLoaded
                ? 'check-circle'
                : model.isDownloaded
                ? 'download'
                : 'cloud-download'
            }
            color={model.isLoaded ? '#4CAF50' : '#666666'}
          />
        )}
      />

      {model.downloadProgress !== undefined && (
        <View style={styles.progressContainer}>
          <ProgressBar
            progress={model.downloadProgress}
            color="#6200EE"
            style={styles.progressBar}
          />
          <Text style={styles.progressText}>
            {(model.downloadProgress * 100).toFixed(0)}%
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        {!model.isDownloaded ? (
          <Button
            mode="contained"
            onPress={handleDownload}
            disabled={isOperating}
            style={styles.button}>
            Download
          </Button>
        ) : !model.isLoaded ? (
          <>
            <Button
              mode="contained"
              onPress={handleLoad}
              disabled={isOperating || modelStore.isContextLoading}
              style={styles.button}>
              Load
            </Button>
            <IconButton
              icon="delete"
              size={20}
              onPress={handleDelete}
              disabled={isOperating}
            />
          </>
        ) : (
          <>
            <Button
              mode="outlined"
              onPress={handleUnload}
              disabled={isOperating}
              style={styles.button}>
              Unload
            </Button>
            {isActive && (
              <Text style={styles.activeText}>● Active</Text>
            )}
          </>
        )}
      </View>
    </Surface>
  );
});

const ModelsScreen = observer(() => {
  return (
    <View style={styles.container}>
      <Surface style={styles.header} elevation={2}>
        <Text variant="titleMedium">Available Models</Text>
        <Text variant="bodySmall" style={styles.subtitle}>
          Download and load a model to start chatting
        </Text>
      </Surface>

      <FlatList
        data={modelStore.models}
        keyExtractor={item => item.id}
        renderItem={({item}) => <ModelItem model={item} />}
        ItemSeparatorComponent={() => <Divider />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text>No models available</Text>
          </View>
        }
      />

      {modelStore.isContextLoading && (
        <Surface style={styles.loadingOverlay} elevation={4}>
          <ProgressBar indeterminate color="#6200EE" />
          <Text style={styles.loadingText}>Loading model...</Text>
        </Surface>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    padding: 16,
    backgroundColor: '#121212',
  },
  subtitle: {
    marginTop: 4,
    color: '#999999',
  },
  list: {
    padding: 8,
  },
  modelItem: {
    marginVertical: 8,
    padding: 8,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
  },
  progressContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  progressText: {
    marginTop: 4,
    fontSize: 12,
    color: '#999999',
    textAlign: 'right',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  button: {
    flex: 1,
  },
  activeText: {
    color: '#D97633',
    fontWeight: 'bold',
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#121212',
  },
  loadingText: {
    marginTop: 8,
    textAlign: 'center',
    color: '#999999',
  },
});

export default ModelsScreen;

