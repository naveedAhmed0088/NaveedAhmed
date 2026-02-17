import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from './AppNavigator';
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';

type AuthNavProp = NativeStackNavigationProp<RootStackParamList>;

export function LoginScreenWrapper() {
  const navigation = useNavigation<AuthNavProp>();
  return (
    <LoginScreen
      onNavigateToSignup={() => navigation.navigate('Signup')}
      onLoginSuccess={() =>
        navigation.reset({ index: 0, routes: [{ name: 'Main' }] })
      }
    />
  );
}

export function SignupScreenWrapper() {
  const navigation = useNavigation<AuthNavProp>();
  return (
    <SignupScreen
      onNavigateToLogin={() => navigation.goBack()}
      onSignupSuccess={() =>
        navigation.reset({ index: 0, routes: [{ name: 'Main' }] })
      }
    />
  );
}
