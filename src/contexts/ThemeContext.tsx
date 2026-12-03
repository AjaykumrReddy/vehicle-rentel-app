import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

interface ThemeContextType {
  isDarkMode: boolean;
  toggleTheme: () => void;
  colors: {
    background: string;
    surface: string;
    card: string;
    text: string;
    textSecondary: string;
    border: string;
    primary: string;
    primarySoft: string;
    onPrimary: string;
    accent: string;
    success: string;
    error: string;
    errorSoft: string;
    inputBg: string;
  };
}

const lightColors = {
  background: '#F6F8FC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#0E1B33',
  textSecondary: '#5B6B85',
  border: '#E3E9F3',
  primary: '#1F5EFF',
  primarySoft: '#E8EFFF',
  onPrimary: '#FFFFFF',
  accent: '#FFB020',
  success: '#12A150',
  error: '#E5484D',
  errorSoft: '#FDECEC',
  inputBg: '#FFFFFF',
};

const darkColors = {
  background: '#0A1020',
  surface: '#121B30',
  card: '#121B30',
  text: '#EEF3FF',
  textSecondary: '#9AA8C4',
  border: '#1F2B47',
  primary: '#5B8CFF',
  primarySoft: '#16254A',
  onPrimary: '#0A1020',
  accent: '#FFB020',
  success: '#30D158',
  error: '#FF6B70',
  errorSoft: '#3A1519',
  inputBg: '#121B30',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('isDarkMode');
      if (savedTheme !== null) {
        setIsDarkMode(JSON.parse(savedTheme));
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const toggleTheme = async () => {
    try {
      const newTheme = !isDarkMode;
      setIsDarkMode(newTheme);
      await AsyncStorage.setItem('isDarkMode', JSON.stringify(newTheme));
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const colors = isDarkMode ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme, colors }}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};