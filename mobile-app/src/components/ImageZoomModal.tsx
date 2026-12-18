import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import type { ImageSource } from 'expo-image';
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface ImageZoomModalProps {
  visible: boolean;
  source: ImageSource;
  title: string;
  onClose: () => void;
}

export function ImageZoomModal({ visible, source, title, onClose }: ImageZoomModalProps) {
  const [zoom, setZoom] = useState(1);
  const { width, height } = Dimensions.get('window');

  function toggleTapZoom() {
    setZoom((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
  }

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.topBar}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Pressable
            onPress={() => {
              setZoom(1);
              onClose();
            }}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          maximumZoomScale={4}
          minimumZoomScale={1}
          horizontal={zoom > 1}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          <Pressable onPress={toggleTapZoom}>
            <Image
              source={source}
              style={{
                width: width * 0.92 * zoom,
                height: height * 0.62 * zoom,
                backgroundColor: '#FFFFFF',
                borderRadius: 16,
              }}
              contentFit="contain"
            />
          </Pressable>
        </ScrollView>

        <View style={styles.controls}>
          <Pressable
            onPress={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            style={styles.ctrlBtn}
          >
            <Ionicons name="remove" size={20} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.zoomLabel}>{zoom.toFixed(1)}x (Tap image to zoom)</Text>
          <Pressable
            onPress={() => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(1))))}
            style={styles.ctrlBtn}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={() => setZoom(1)} style={styles.resetBtn}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.95)',
    justifyContent: 'space-between',
    paddingVertical: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    gap: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  ctrlBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomLabel: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  resetBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#0B5ED7',
  },
  resetText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
