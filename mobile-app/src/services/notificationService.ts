import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getApiBaseUrl } from '@/config/env';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<{
  token: string | null;
  note: string;
}> {
  if (Platform.OS === 'web') {
    return { token: null, note: 'Web push requires service worker; using real-time Firestore notifications.' };
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('califnco-orders', {
        name: 'Califnco Orders & Service Updates',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0B5ED7',
      });
    }

    if (!Device.isDevice) {
      return { token: null, note: 'Emulator detected; local notifications enabled.' };
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return { token: null, note: 'Push notification permission was not granted.' };
    }

    // Attempt native FCM / APNs token first (works in EAS/standalone APK builds)
    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      if (deviceToken?.data) {
        return { token: String(deviceToken.data), note: 'Registered native FCM device token.' };
      }
    } catch {
      // Fallback to Expo Push Token if projectId is configured
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (projectId) {
      const expoToken = await Notifications.getExpoPushTokenAsync({ projectId });
      return { token: expoToken.data, note: 'Registered Expo push token.' };
    }

    return {
      token: null,
      note: 'Local notifications ready. Remote push token requires an EAS projectId / development build.',
    };
  } catch (err) {
    return {
      token: null,
      note: err instanceof Error ? err.message : 'Push token unavailable in current runtime.',
    };
  }
}

export async function triggerLocalNotification(title: string, body: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Non-fatal in unsupported runtimes
  }
}

export async function dispatchMultiChannelNotification(payload: {
  userId?: string;
  toEmail?: string;
  toPhone?: string;
  toName?: string;
  pushTokens?: string[];
  title: string;
  message: string;
  type: 'order' | 'dealer' | 'service' | 'system';
  referenceId?: string;
}): Promise<{ push: string; email: string; sms: string }> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return {
      push: 'local_only_no_api_url',
      email: 'skipped_no_api_url',
      sms: 'skipped_no_api_url',
    };
  }

  try {
    const resp = await fetch(`${baseUrl}/api/notifications/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      return { push: 'api_error', email: 'api_error', sms: 'api_error' };
    }
    const data = (await resp.json()) as { channelStatus?: { push: string; email: string; sms: string } };
    return data.channelStatus || { push: 'unknown', email: 'unknown', sms: 'unknown' };
  } catch {
    return { push: 'network_error', email: 'network_error', sms: 'network_error' };
  }
}
