import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Placeholder screen components (We will build these out next!)
import HomeScreen from './src/screens/HomeScreen';
import StudyScreen from './src/screens/StudyScreen';
import GeneratorScreen from './src/screens/GeneratorScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator 
          initialRouteName="Home"
          screenOptions={{
            headerStyle: { backgroundColor: '#4F46E5' }, // Modern Indigo header
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: 'bold' },
            cardStyle: { backgroundColor: '#F9FAFB' } // Light gray canvas background
          }}
        >
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: '🎯 My Flashcard Decks' }} />
          <Stack.Screen name="Study" component={StudyScreen} options={{ title: '⚡ Active Recall Session' }} />
          <Stack.Screen name="Generator" component={GeneratorScreen} options={{ title: '🧠 AI Card Generator' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}