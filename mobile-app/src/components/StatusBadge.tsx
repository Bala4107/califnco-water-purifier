import { StyleSheet, Text, View } from 'react-native';

const COLOR_MAP: Record<string, { bg: string; text: string }> = {
  placed: { bg: '#E0F2FE', text: '#0369A1' },
  confirmed: { bg: '#DBEAFE', text: '#1D4ED8' },
  processing: { bg: '#E0E7FF', text: '#4338CA' },
  shipped: { bg: '#FEF3C7', text: '#B45309' },
  delivered: { bg: '#DCFCE7', text: '#15803D' },
  cancelled: { bg: '#FEE2E2', text: '#B91C1C' },
  paid: { bg: '#DCFCE7', text: '#15803D' },
  pending: { bg: '#FEF3C7', text: '#B45309' },
  failed: { bg: '#FEE2E2', text: '#B91C1C' },
  approved: { bg: '#DCFCE7', text: '#15803D' },
  rejected: { bg: '#FEE2E2', text: '#B91C1C' },
  requested: { bg: '#E0F2FE', text: '#0369A1' },
  assigned: { bg: '#E0E7FF', text: '#4338CA' },
  in_progress: { bg: '#FEF3C7', text: '#B45309' },
  completed: { bg: '#DCFCE7', text: '#15803D' },
};

export function StatusBadge({ status }: { status: string }) {
  const style = COLOR_MAP[status] || { bg: '#F1F5F9', text: '#334155' };
  return (
    <View style={[styles.pill, { backgroundColor: style.bg }]}>
      <Text style={[styles.label, { color: style.text }]}>{status.replace(/_/g, ' ').toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
