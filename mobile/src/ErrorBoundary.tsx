import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
  info: string | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, info: null };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    this.setState({ info: info.componentStack ?? null });
    console.error('App render error:', error.message, info.componentStack);
  }

  render() {
    const { error, info } = this.state;
    if (error === null) {
      return this.props.children;
    }
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Ошибка приложения</Text>
        <ScrollView style={styles.box}>
          <Text style={styles.text}>{String(error.message || error)}</Text>
          {info !== null && <Text style={styles.stack}>{info}</Text>}
        </ScrollView>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c', padding: 20, paddingTop: 60 },
  title: { color: '#f97316', fontSize: 20, fontWeight: '700', marginBottom: 12 },
  box: { flex: 1, backgroundColor: '#1c212b', borderRadius: 12, padding: 12 },
  text: { color: '#fecaca', fontSize: 14 },
  stack: { color: '#a1a1aa', fontSize: 11, marginTop: 12 },
});
