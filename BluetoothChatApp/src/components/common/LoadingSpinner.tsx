import React from 'react';
import {
  View,
  ActivityIndicator,
  Text,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Theme } from '../../utils/theme';

interface LoadingSpinnerProps {
  size?: 'small' | 'large';
  color?: string;
  text?: string;
  style?: ViewStyle;
  theme: Theme;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'large',
  color,
  text,
  style,
  theme,
}) => {
  const getSpinnerColor = (): string => {
    return color || theme.colors.primary;
  };

  const getTextStyle = (): any => {
    return {
      fontSize: 16,
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    };
  };

  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator
        size={size}
        color={getSpinnerColor()}
      />
      {text && (
        <Text style={getTextStyle()}>
          {text}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LoadingSpinner;
