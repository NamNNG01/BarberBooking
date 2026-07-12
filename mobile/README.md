# Barber Booking Mobile App

React Native (Expo) frontend for the Barber Booking System.

## Tech stack

- React Native JavaScript
- Expo
- React Navigation
- Axios
- AsyncStorage for JWT token storage

## Project structure

```txt
mobile/
├── App.js
├── app.json
├── package.json
└── src/
    ├── api/
    │   ├── client.js
    │   └── endpoints.js
    ├── components/
    │   ├── Button.js
    │   ├── EmptyState.js
    │   ├── Input.js
    │   └── Screen.js
    ├── constants/
    │   └── theme.js
    ├── context/
    │   └── AuthContext.js
    ├── navigation/
    │   └── AppNavigator.js
    └── screens/
        ├── auth/
        │   ├── LoginScreen.js
        │   └── RegisterScreen.js
        ├── barber/
        │   ├── BarberScheduleScreen.js
        │   └── BookingManagementScreen.js
        └── customer/
            ├── BarberDetailScreen.js
            ├── BookingScreen.js
            ├── HomeScreen.js
            ├── MyBookingsScreen.js
            └── ProfileScreen.js
```

## Setup

```bash
cd mobile
npm install
npm start
```

## Backend URL

The API base URL is configured in `src/api/client.js`:

```js
const API_BASE_URL = 'http://localhost:3000/api';
```

For Android emulator, use `http://10.0.2.2:3000/api`.
For a physical device, use your computer LAN IP, for example `http://192.168.1.10:3000/api`.

## Implemented screens

### Auth
- LoginScreen
- RegisterScreen

### CUSTOMER
- HomeScreen: lists barbers
- BarberDetailScreen: barber detail and booking CTA
- BookingScreen: select date, service, slot, create booking
- MyBookingsScreen: list customer's bookings
- ProfileScreen: profile and logout

### BARBER
- BarberScheduleScreen: bookings by date
- BookingManagementScreen: manage bookings and status

## Features

- JWT persisted with AsyncStorage
- Axios interceptor attaches Bearer token
- Role-based navigation for CUSTOMER and BARBER
- Stack + tab navigation
- Loading, empty, and error states
- Simple professional UI
