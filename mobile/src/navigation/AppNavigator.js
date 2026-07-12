import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../constants/theme';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import HomeScreen from '../screens/customer/HomeScreen';
import BarberDetailScreen from '../screens/customer/BarberDetailScreen';
import BookingScreen from '../screens/customer/BookingScreen';
import MyBookingsScreen from '../screens/customer/MyBookingsScreen';
import ProfileScreen from '../screens/customer/ProfileScreen';
import BarberScheduleScreen from '../screens/barber/BarberScheduleScreen';
import BookingManagementScreen from '../screens/barber/BookingManagementScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: COLORS.primary },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '800' }
};

const CustomerTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: COLORS.secondary,
      tabBarInactiveTintColor: COLORS.muted,
      headerShown: false
    }}
  >
    <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Barbers' }} />
    <Tab.Screen name="MyBookings" component={MyBookingsScreen} options={{ title: 'Bookings' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

const BarberTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: COLORS.secondary,
      tabBarInactiveTintColor: COLORS.muted,
      headerShown: false
    }}
  >
    <Tab.Screen name="Schedule" component={BarberScheduleScreen} />
    <Tab.Screen name="ManageBookings" component={BookingManagementScreen} options={{ title: 'Bookings' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

const AuthStack = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Login' }} />
    <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create account' }} />
  </Stack.Navigator>
);

const CustomerStack = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="CustomerTabs" component={CustomerTabs} options={{ headerShown: false }} />
    <Stack.Screen name="BarberDetail" component={BarberDetailScreen} options={{ title: 'Barber Detail' }} />
    <Stack.Screen name="Booking" component={BookingScreen} options={{ title: 'Book appointment' }} />
  </Stack.Navigator>
);

const BarberStack = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="BarberTabs" component={BarberTabs} options={{ headerShown: false }} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const { user, booting } = useAuth();

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? <AuthStack /> : user.role === 'BARBER' ? <BarberStack /> : <CustomerStack />}
    </NavigationContainer>
  );
};

export default AppNavigator;
