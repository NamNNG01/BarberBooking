import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { COLORS } from '../constants/theme';

const Button = ({ title, onPress, loading, variant = 'primary', disabled }) => {
  const isOutline = variant === 'outline';
  return (
    <Pressable
      style={[styles.button, isOutline && styles.outline, (disabled || loading) && styles.disabled]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? COLORS.primary : '#fff'} />
      ) : (
        <Text style={[styles.text, isOutline && styles.outlineText]}>{title}</Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  outline: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary
  },
  disabled: {
    opacity: 0.55
  },
  text: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16
  },
  outlineText: {
    color: COLORS.primary
  }
});

export default Button;
