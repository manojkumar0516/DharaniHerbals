import React, { useEffect } from 'react';
import {
  View,
  Image,
  StyleSheet,
  ActivityIndicator,
  Text,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { useAuthStore } from '../store/useAuthStore';

export default function SplashScreen() {
  const navigation = useNavigation<any>();

  useEffect(() => {
    const navigateUser = async () => {
      try {
        const user = useAuthStore.getState().user;
        const isAdmin = user?.role === 'admin';

        setTimeout(() => {
          navigation.replace(
            isAdmin ? 'AdminPortal' : 'MainTabs'
          );
        }, 1000);
      } catch (error) {
        console.log('Splash navigation error:', error);

        navigation.replace('MainTabs');
      }
    };

    navigateUser();
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      <ActivityIndicator
        size="large"
        color={colors.primary}
        style={styles.loader}
      />

      <Text style={styles.loadingText}>
        Loading...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  logo: {
    width: 220,
    height: 100,
    marginBottom: 30,
  },

  loader: {
    marginTop: 10,
  },

  loadingText: {
    marginTop: 15,
    fontSize: 15,
    color: '#64748B',
    fontWeight: '500',
  },
});