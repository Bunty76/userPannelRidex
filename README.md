<div align="center">
  <h1>🚖 Ridex User Panel</h1>
  <p><b>The ultimate ride-hailing passenger application</b></p>

  [![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
  [![Redux](https://img.shields.io/badge/Redux-593D88?style=for-the-badge&logo=redux&logoColor=white)](https://redux.js.org/)
  [![Firebase](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)](https://firebase.google.com/)
  [![Google Maps](https://img.shields.io/badge/Google_Maps-4285F4?style=for-the-badge&logo=google-maps&logoColor=white)](https://developers.google.com/maps)
</div>

---

## 📖 Project Overview

**Ridex User Panel** is a production-ready, feature-rich ride-hailing mobile application (similar to Uber/Ola) designed exclusively for passengers. It handles the complete user journey: from seamless phone authentication and interactive map-based ride booking, to live driver tracking and comprehensive ride history. 

This project operates as the core user frontend in the **Ridex Ecosystem**, communicating securely with the **Ridex Backend (Node.js)** and interacting alongside the **Drivero (Driver App)**.

---

## ✨ Key Features (What it does)

### 🔐 1. Seamless Authentication
- **Phone Number Login:** Frictionless login flow via mobile numbers.
- **OTP Verification:** Highly secure Firebase-powered OTP verification.
- **Session Management:** Persistent login using encrypted `AsyncStorage`.

### 🏠 2. Intelligent Ride Booking
- **Smart Location:** Auto-detects current location using high-accuracy GPS.
- **Places Autocomplete:** Powered by Google Places API for snappy pickup/drop-off searches.
- **Vehicle Selection:** Choose from multiple ride tiers (Bike, Auto, Mini, Prime) with dynamic pricing.

### 📍 3. Live Maps & Tracking
- **Interactive Maps:** Smooth map view utilizing `react-native-maps`.
- **Dynamic Routing:** Draws precise polylines between pickup and drop-off.
- **Live Status:** Real-time updates via WebSockets (Searching -> Assigned -> Arriving -> Started -> Completed).

### 💳 4. Fares & Payments
- **Smart Estimates:** Calculates distance, ETA, and estimated fares before booking.
- **Multiple Options:** Supports Cash, UPI, Wallet, and Credit/Debit Cards.

### 👤 5. User Profile & History
- **Ride History:** Detailed logs of past rides and electronic invoices.
- **Saved Places:** Quick access to home, work, and custom saved addresses.
- **Push Notifications:** Powered by FCM for ride alerts and promos.

---

## 📂 Project Architecture

The app follows a scalable and modular folder structure:

```text
src/
├── assets/          # Images, icons, and custom fonts
├── components/      # Reusable UI elements (Buttons, Cards, Inputs)
├── navigation/      # React Navigation setup (Stacks, Tabs, Drawers)
├── screens/         # Main application screens
│   ├── Auth/        # Splash, Login, OTP Verification
│   ├── Home/        # MapView, LocationSearch, RideOptions
│   ├── Ride/        # Live Tracking, Ride Status, Invoice
│   └── Profile/     # User Settings, Ride History
├── services/        # API calls (Axios), Firebase config, Socket listeners
├── store/           # Redux setup (Actions, Reducers, Store)
├── utils/           # Helper functions (Formatting, Validators)
└── constants/       # App-wide constants (Colors, Theme, API URLs)
```

---

## 🛠 Getting Started (How to run it)

Follow these steps to run the Ridex User Panel locally on your development machine.

### Prerequisites
- Node.js (v18+)
- Java Development Kit (JDK 17)
- Android Studio & Android SDK
- Ruby & CocoaPods (for iOS development on Mac)
- *Note: This is a React Native CLI project (No Expo).*

### 1. Installation
Clone the repository and install dependencies:
```bash
git clone <repository-url>
cd userPannelRidex
npm install
```

### 2. Environment Setup
Create a `.env` file in the root directory. This is securely ignored by Git.

```env
# Network Configuration
API_BASE_URL=http://<YOUR_LOCAL_IP>:PORT/api
SOCKET_URL=http://<YOUR_LOCAL_IP>:PORT

# API Keys
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

### 3. Run the Application

**Start the Metro Bundler:**
```bash
npm start
```

**Run on Android:**
Make sure your emulator is running or an Android device is connected via USB.
```bash
npm run android
```

**Run on iOS (macOS only):**
```bash
cd ios && pod install && cd ..
npm run ios
```

---

## 🌐 Backend Integration

The app is fully integrated with a custom backend. Example API endpoints utilized:
- `POST /auth/login` - Initiate login via phone number.
- `POST /auth/verify-otp` - Verify OTP and fetch auth tokens.
- `GET /rides/estimate` - Calculate fare, distance, and ETA.
- `POST /rides/book` - Broadcast ride request to nearby drivers.
- `GET /rides/history` - Fetch user's completed rides.

---

## 🛡 App Permissions

To function correctly, the app requires the following device permissions:
- **Android:**
  - `ACCESS_FINE_LOCATION` & `ACCESS_COARSE_LOCATION` (GPS Tracking)
  - `INTERNET` (API Communication)
- **iOS:**
  - `NSLocationWhenInUseUsageDescription` (Location access during app use)

---

## 🚀 Future Enhancements
- [ ] Implement Live Ride Sharing (Share ETA with contacts).
- [ ] In-app chat and VoIP calls between passenger and driver.
- [ ] Comprehensive driver rating and feedback system.
- [ ] AI-based dynamic fare prediction based on traffic/weather.
