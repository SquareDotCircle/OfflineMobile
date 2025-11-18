import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {RetrievedDocument} from '../types';

interface SourceListProps {
  sources: RetrievedDocument[];
  onSourceTap: (source: RetrievedDocument, index: number) => void;
}

export const SourceList: React.FC<SourceListProps> = ({sources, onSourceTap}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.header}>Sources</Text>
      <View style={styles.sourcesList}>
        {sources.map((source, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.sourceChip}
            onPress={() => onSourceTap(source, idx)}
            activeOpacity={0.7}
          >
            <View style={styles.numberCircle}>
              <Text style={styles.numberText}>{idx + 1}</Text>
            </View>
            <Text style={styles.sourceName} numberOfLines={1}>
              {source.doc.title}
            </Text>
            {source.llmRelevanceScore !== undefined && (
              <View style={[
                styles.relevanceDot,
                source.llmRelevanceScore >= 0.7 ? styles.highRelevanceDot :
                source.llmRelevanceScore >= 0.5 ? styles.mediumRelevanceDot :
                styles.lowRelevanceDot
              ]} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  header: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    marginBottom: 8,
  },
  sourcesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
    maxWidth: '48%',
  },
  numberCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: 'bold',
  },
  sourceName: {
    fontSize: 12,
    color: '#bbb',
    flex: 1,
  },
  relevanceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  highRelevanceDot: {
    backgroundColor: '#4CAF50',
  },
  mediumRelevanceDot: {
    backgroundColor: '#FFC107',
  },
  lowRelevanceDot: {
    backgroundColor: '#FF5722',
  },
});

