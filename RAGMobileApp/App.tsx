import React, {useEffect} from 'react';
import {SafeAreaView, StatusBar, StyleSheet} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createDrawerNavigator} from '@react-navigation/drawer';
import {Provider as PaperProvider, MD3DarkTheme} from 'react-native-paper';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {BottomSheetModalProvider} from '@gorhom/bottom-sheet';
import {observer} from 'mobx-react';

// Screens
import ChatScreen from './src/screens/ChatScreen';
import ModelsScreen from './src/screens/ModelsScreen';
import SettingsScreen from './src/screens/SettingsScreen';

// Stores
import {ragStore, uiStore} from './src/store';

const Drawer = createDrawerNavigator();

const App = observer(() => {
  useEffect(() => {
    // Initialize RAG system on app start
    ragStore.initializeDatabase().catch(error => {
      console.error('Failed to initialize RAG system:', error);
      uiStore.setError(
        'Failed to initialize Wikipedia database',
        error.message,
      );
    });
  }, []);

  const theme = {
    ...MD3DarkTheme,
    colors: {
      ...MD3DarkTheme.colors,
      primary: '#D97633',
      primaryContainer: '#8B4513',
      secondary: '#D9A033',
      secondaryContainer: '#8B6914',
      background: '#000000',
      surface: '#121212',
      surfaceVariant: '#1E1E1E',
      error: '#CF6679',
      onPrimary: '#000000',
      onSecondary: '#000000',
      onBackground: '#E0E0E0',
      onSurface: '#E0E0E0',
      outline: '#D97633',
    },
  };

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <BottomSheetModalProvider>
        <PaperProvider theme={theme}>
          <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#000000" />
            <NavigationContainer>
              <Drawer.Navigator
                initialRouteName="Chat"
                screenOptions={{
                  headerStyle: {
                    backgroundColor: theme.colors.primary,
                  },
                  headerTintColor: '#FFFFFF',
                  headerTitleStyle: {
                    fontWeight: 'bold',
                  },
                }}>
                <Drawer.Screen
                  name="Chat"
                  component={ChatScreen}
                  options={{title: 'RAG Chat'}}
                />
                <Drawer.Screen
                  name="Models"
                  component={ModelsScreen}
                  options={{title: 'Models'}}
                />
                <Drawer.Screen
                  name="Settings"
                  component={SettingsScreen}
                  options={{title: 'Settings'}}
                />
              </Drawer.Navigator>
            </NavigationContainer>
          </SafeAreaView>
        </PaperProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});

export default App;
