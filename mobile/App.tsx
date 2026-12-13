import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

import DetailScreen from './src/screens/DetailScreen';
import HomeScreen from './src/screens/HomeScreen';
import CreatePetScreen from './src/screens/CreatePetScreen';
import FirstAidScreen from './src/screens/FirstAidScreen';
import LoginScreen from './src/screens/LoginScreen';
import { api, getStoredUser, getToken } from './src/lib/api';
import { addNotificationResponseHandler, enablePushNotifications } from './src/lib/push';
import { Pet } from './src/types';

type Screen = 'home' | 'login' | 'create' | 'firstaid' | 'detail';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);

  useEffect(() => {
    void (async () => {
      const token = await getToken();
      if (token) {
        const stored = await getStoredUser();
        setUserEmail(stored?.email ?? null);
      }
    })();
  }, []);

  const openPet = useCallback((petId: number) => {
    void (async () => {
      try {
        const pet = await api.getPet(petId);
        setSelectedPet(pet);
        setScreen('detail');
      } catch {
        Alert.alert('Ошибка', 'Не удалось открыть объявление');
      }
    })();
  }, []);

  useEffect(() => addNotificationResponseHandler(openPet), [openPet]);

  async function handleLogout() {
    await api.logout();
    setUserEmail(null);
    setScreen('home');
  }

  function handleEnablePush() {
    void enablePushNotifications().then((result) => {
      Alert.alert(result.ok ? 'Готово' : 'Внимание', result.message);
    });
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setScreen('home')}>
          <Text style={styles.logo}>🐾 Питомец рядом</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          {userEmail !== null ? (
            <>
              <TouchableOpacity onPress={handleLogout}>
                <Text style={styles.headerLink}>Выйти</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity onPress={() => setScreen('login')}>
              <Text style={styles.headerLink}>Войти</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleEnablePush}>
            <Text style={styles.headerLink}>🔔</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>
        {screen === 'home' && (
          <HomeScreen
            onOpenPet={(pet) => {
              setSelectedPet(pet);
              setScreen('detail');
            }}
          />
        )}
        {screen === 'login' && (
          <LoginScreen onAuthenticated={setUserEmail} onBack={() => setScreen('home')} />
        )}
        {screen === 'create' && (
          <CreatePetScreen
            onCreated={() => {
              Alert.alert('Опубликовано', 'Объявление отправлено на модерацию.');
              setScreen('home');
            }}
            onBack={() => setScreen('home')}
          />
        )}
        {screen === 'firstaid' && <FirstAidScreen />}
        {screen === 'detail' && selectedPet !== null && (
          <DetailScreen pet={selectedPet} onBack={() => setScreen('home')} />
        )}
      </View>

      {(screen === 'home' || screen === 'firstaid') && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.footerButton} onPress={() => setScreen('home')}>
            <Text style={[styles.footerText, screen === 'home' && styles.footerTextActive]}>
              Лента
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => {
              void (async () => {
                const token = await getToken();
                if (!token) {
                  Alert.alert('Нужен вход', 'Чтобы создать объявление, войдите в аккаунт.');
                  setScreen('login');
                  return;
                }
                setScreen('create');
              })();
            }}
          >
            <Text style={styles.createButtonText}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.footerButton} onPress={() => setScreen('firstaid')}>
            <Text style={[styles.footerText, screen === 'firstaid' && styles.footerTextActive]}>
              Помощь
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#12151c', paddingTop: 44 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#27303f',
  },
  logo: { color: '#fafafa', fontSize: 18, fontWeight: '700' },
  headerActions: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  headerLink: { color: '#f97316', fontSize: 15 },
  body: { flex: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#27303f',
    paddingVertical: 10,
    backgroundColor: '#12151c',
  },
  footerButton: { flex: 1, alignItems: 'center' },
  footerText: { color: '#a1a1aa', fontSize: 14 },
  footerTextActive: { color: '#f97316', fontWeight: '700' },
  createButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f97316',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
  },
  createButtonText: { color: '#12151c', fontSize: 30, fontWeight: '700', marginTop: -2 },
});
