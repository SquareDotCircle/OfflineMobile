import React, {useMemo} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import BottomSheet, {BottomSheetScrollView} from '@gorhom/bottom-sheet';
import {IconButton} from 'react-native-paper';
import {RetrievedDocument} from '../types';

interface SourceModalProps {
  bottomSheetRef: React.RefObject<BottomSheet>;
  selectedSource: RetrievedDocument | null;
  sourceIndex: number;
  onClose: () => void;
}

export const SourceModal: React.FC<SourceModalProps> = ({
  bottomSheetRef,
  selectedSource,
  sourceIndex,
  onClose,
}) => {
  const snapPoints = useMemo(() => ['70%', '90%'], []);

  if (!selectedSource) return null;

  const doc = selectedSource.doc;

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      onClose={onClose}
      backgroundStyle={styles.bottomSheetBackground}
      handleIndicatorStyle={styles.handleIndicator}
    >
      <BottomSheetScrollView style={styles.modalContent}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.sourceNumberLarge}>
              <Text style={styles.sourceNumberTextLarge}>{sourceIndex + 1}</Text>
            </View>
            <Text style={styles.headerTitle}>Source {sourceIndex + 1}</Text>
          </View>
          <IconButton icon="close" iconColor="#999" size={20} onPress={onClose} />
        </View>

        {/* Title */}
        <Text style={styles.modalTitle}>{doc.title}</Text>

        {/* Metadata */}
        <View style={styles.modalMetaRow}>
          <Text style={styles.modalMeta}>Chunk {doc.chunk_index}</Text>
          <Text style={styles.modalDivider}>•</Text>
          <Text style={styles.modalMeta}>{doc.category}</Text>
          {selectedSource.llmRelevanceScore !== undefined && (
            <>
              <Text style={styles.modalDivider}>•</Text>
              <View style={[
                styles.relevanceBadgeLarge,
                selectedSource.llmRelevanceScore >= 0.7 ? styles.highRelevance :
                selectedSource.llmRelevanceScore >= 0.5 ? styles.mediumRelevance :
                styles.lowRelevance
              ]}>
                <Text style={styles.relevanceText}>
                  {(selectedSource.llmRelevanceScore * 100).toFixed(0)}% relevant
                </Text>
              </View>
            </>
          )}
          {selectedSource.isNeighbor && (
            <>
              <Text style={styles.modalDivider}>•</Text>
              <View style={styles.contextBadge}>
                <Text style={styles.contextText}>Context</Text>
              </View>
            </>
          )}
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Content */}
        <View style={styles.contentContainer}>
          <Text style={styles.contentText} selectable>
            {doc.content}
          </Text>
        </View>

        {/* Footer Stats */}
        <View style={styles.modalFooter}>
          <Text style={styles.footerText}>{doc.word_count} words</Text>
          <Text style={styles.modalDivider}>•</Text>
          <Text style={styles.footerText}>{doc.content.length} characters</Text>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  bottomSheetBackground: {
    backgroundColor: '#1a1a1a',
  },
  handleIndicator: {
    backgroundColor: '#666',
  },
  modalContent: {
    paddingHorizontal: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 14,
    color: '#999',
    fontWeight: '600',
  },
  sourceNumberLarge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceNumberTextLarge: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  modalTitle: {
    fontSize: 18,
    color: '#e0e0e0',
    fontWeight: '600',
    marginBottom: 12,
    lineHeight: 24,
  },
  modalMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  modalMeta: {
    fontSize: 12,
    color: '#999',
  },
  modalDivider: {
    fontSize: 12,
    color: '#666',
  },
  relevanceBadgeLarge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  relevanceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  highRelevance: {
    backgroundColor: '#1b3a1b',
    color: '#4CAF50',
  },
  mediumRelevance: {
    backgroundColor: '#3a3000',
    color: '#FFC107',
  },
  lowRelevance: {
    backgroundColor: '#3a1a1a',
    color: '#FF5722',
  },
  contextBadge: {
    backgroundColor: '#3a3000',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  contextText: {
    fontSize: 11,
    color: '#FFC107',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#333',
    marginBottom: 16,
  },
  contentContainer: {
    backgroundColor: '#141414',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  contentText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#ccc',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  footerText: {
    fontSize: 11,
    color: '#666',
  },
});

