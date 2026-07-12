import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import EmptyState from '../../components/EmptyState';
import { barberApi } from '../../api/endpoints';
import { COLORS, SHADOW, SPACING } from '../../constants/theme';

const HomeScreen = ({ navigation }) => {
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBarbers = useCallback(async () => {
    try {
      setError('');
      const response = await barberApi.list();
      setBarbers(response.data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBarbers();
  }, [fetchBarbers]);

  const renderItem = ({ item }) => (
    <Pressable style={styles.card} onPress={() => navigation.navigate('BarberDetail', { barber_id: item.id })}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{item.name?.charAt(0) || 'B'}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>{item.experience || 0} years experience</Text>
        <Text style={styles.meta}>{item.tier}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );

  if (loading) {
    return <Screen style={styles.center}><ActivityIndicator size="large" color={COLORS.secondary} /></Screen>;
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Choose your barber</Text>
        <Text style={styles.subtitle}>Find a professional and book a slot.</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={barbers}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchBarbers} />}
        ListEmptyComponent={<EmptyState title="No barbers yet" message="Please check again later." />}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { padding: SPACING.lg, paddingBottom: SPACING.sm },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.primary },
  subtitle: { marginTop: 4, color: COLORS.muted },
  list: { padding: SPACING.md, gap: SPACING.md },
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.surface, borderRadius: 16, padding: SPACING.md, ...SHADOW },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  name: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  meta: { marginTop: 3, color: COLORS.muted },
  chevron: { fontSize: 32, color: COLORS.secondary },
  error: { marginHorizontal: SPACING.lg, color: COLORS.danger }
});

export default HomeScreen;
