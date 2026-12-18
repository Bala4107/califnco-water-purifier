
import { useMemo } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { useStore } from '../context/StoreContext';

export default function NotificationsScreen() {
  const {
    notifications,
    unreadNotifications,
    readNotification,
  } = useStore();

  const sortedNotifications = useMemo(
    () =>
      [...notifications].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      ),
    [notifications]
  );

  async function handleMarkAsRead(id: string) {
    try {
      await readNotification(id);
    } catch (error) {
      console.error('Unable to mark notification as read:', error);
      Alert.alert('Error', 'Unable to update this notification.');
    }
  }

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleString();
  }

  function getTypeLabel(type: string) {
    switch (type) {
      case 'order':
        return 'ORDER';
      case 'service':
        return 'SERVICE';
      case 'dealer':
        return 'DEALER';
      default:
        return 'SYSTEM';
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>

        <Text style={styles.title}>Notifications</Text>
        <Text style={styles.subtitle}>
          Stay updated on your orders and services.
        </Text>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {unreadNotifications}
          </Text>
          <Text style={styles.summaryLabel}>
            Unread Notifications
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      >
        {sortedNotifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyTitle}>
              No Notifications Yet
            </Text>
            <Text style={styles.emptyText}>
              Your order and service updates will appear here.
            </Text>
          </View>
        ) : (
          sortedNotifications.map((item) => (
            <View
              key={item.id}
              style={[
                styles.notificationCard,
                !item.read && styles.unreadCard,
              ]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.typeLabel}>
                  {getTypeLabel(item.type)}
                </Text>

                {!item.read && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadBadgeText}>
                      NEW
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.notificationTitle}>
                {item.title}
              </Text>

              <Text style={styles.notificationBody}>
                {item.body}
              </Text>

              <Text style={styles.date}>
                {formatDate(item.createdAt)}
              </Text>

              {item.referenceId ? (
                <Text style={styles.reference}>
                  Reference: {item.referenceId}
                </Text>
              ) : null}

              {!item.read && (
                <Pressable
                  style={styles.readButton}
                  onPress={() => handleMarkAsRead(item.id)}
                >
                  <Text style={styles.readButtonText}>
                    Mark as Read
                  </Text>
                </Pressable>
              )}

              {item.read && (
                <Text style={styles.readLabel}>
                  ✓ Read
                </Text>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F8FC',
  },
  header: {
    padding: 20,
    paddingBottom: 12,
  },
  back: {
    color: '#1677D2',
    fontSize: 16,
    marginBottom: 18,
    fontWeight: '600',
  },
  title: {
    color: '#14243A',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 7,
  },
  summaryCard: {
    backgroundColor: '#E8F2FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  summaryNumber: {
    color: '#1677D2',
    fontSize: 27,
    fontWeight: '800',
  },
  summaryLabel: {
    color: '#475569',
    fontSize: 13,
    marginTop: 3,
  },
  list: {
    padding: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 30,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#14243A',
    fontSize: 18,
    fontWeight: '800',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE4EE',
    padding: 16,
    marginBottom: 13,
  },
  unreadCard: {
    borderColor: '#1677D2',
    backgroundColor: '#F8FBFF',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeLabel: {
    color: '#1677D2',
    fontSize: 11,
    fontWeight: '800',
  },
  unreadBadge: {
    backgroundColor: '#1677D2',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  notificationTitle: {
    color: '#14243A',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
  },
  notificationBody: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
  },
  date: {
    color: '#8993A4',
    fontSize: 11,
    marginTop: 12,
  },
  reference: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 5,
  },
  readButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#1677D2',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    marginTop: 14,
  },
  readButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  readLabel: {
    color: '#16A34A',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
  },
});
