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
import PushScreen from './src/screens/PushScreen';
import MyPetsScreen from './src/screens/MyPetsScreen';
import AnimalControlScreen from './src/screens/AnimalControlScreen';
import { api, getStoredUser, getToken } from './src/lib/api';
import { addNotificationResponseHandler } from './src/lib/push';
import { AppThemeProvider, useAppTheme, type Palette } from './src/lib/theme';
import { Pet } from './src/types';

type Screen =
  | 'home'
  | 'login'
  | 'create'
  | 'firstaid'
  | 'detail'
  | 'push'
  | 'mypets'
  | 'animalcontrol';

export default function App() {
  return (
    <AppThemeProvider>
      <AppInner />
    </AppThemeProvider>
  );
}

function AppInner() {
  const { c, theme } = useAppTheme();
  const styles = makeStyles(c);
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

  function openCreate() {
    void (async () => {
      const token = await getToken();
      if (!token) {
        Alert.alert('Нужен вход', 'Чтобы создать объявление, войдите в аккаунт.');
        setScreen('login');
        return;
      }
      setScreen('create');
    })();
  }

  return (
    <View style={styles.root}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setScreen('home')}>
          <Text style={styles.logo}>🐾 FoxTrail</Text>
        </TouchableOpacity>
        {userEmail !== null ? (
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => setScreen('push')}>
              <Text style={styles.headerLink}>{'\ud83d\udd14'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleLogout}>
              <Text style={styles.headerLink}>Выйти</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setScreen('login')}>
            <Text style={styles.headerLink}>Войти</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.body}>
        {screen === 'home' && (
          <HomeScreen
            onOpenPet={(pet) => {
              setSelectedPet(pet);
              setScreen('detail');
            }}
            onOpenCreate={openCreate}
            onOpenFirstAid={() => setScreen('firstaid')}
            onOpenPush={() => setScreen('push')}
            onOpenMyPets={() => setScreen('mypets')}
            onOpenAnimalControl={() => setScreen('animalcontrol')}
            isLoggedIn={userEmail !== null}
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
        {screen === 'push' && <PushScreen onBack={() => setScreen('home')} />}
        {screen === 'mypets' && (
          <MyPetsScreen
            onBack={() => setScreen('home')}
            onOpenPet={(pet) => {
              setSelectedPet(pet);
              setScreen('detail');
            }}
          />
        )}
        {screen === 'animalcontrol' && (
          <AnimalControlScreen onBack={() => setScreen('home')} />
        )}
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
          <TouchableOpacity style={styles.createButton} onPress={openCreate}>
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

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg, paddingTop: 44 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.bg,
    },
    logo: { color: c.text, fontSize: 18, fontWeight: '800' },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    headerLink: { color: c.accent, fontSize: 15, fontWeight: '600' },
    body: { flex: 1 },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingVertical: 10,
      backgroundColor: c.bg,
    },
    footerButton: { flex: 1, alignItems: 'center' },
    footerText: { color: c.subtext, fontSize: 14 },
    footerTextActive: { color: c.accent, fontWeight: '700' },
    createButton: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: -26,
    },
    createButtonText: { color: c.onAccent, fontSize: 30, fontWeight: '700', marginTop: -2 },
  });
