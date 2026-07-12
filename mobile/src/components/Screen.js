import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

const Screen = ({ children, style }) => (
  <SafeAreaView style={[styles.screen, style]}>{children}</SafeAreaView>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background
  }
});

export default Screen;
