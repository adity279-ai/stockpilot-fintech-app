# StockPilot Next Real Version

This project already includes:
- live stock API scaffold
- candlestick chart page
- saved watchlist + portfolio UI
- AI buy/sell signal logic
- push alerts scaffold
- auth backend-ready UI
- analytics dashboard

## Run on PC
```bash
npm install
npx expo start
```

## Build APK
```bash
npx eas login
npx eas build -p android --profile preview
```

## Connect real services
Open `app.json` and fill:
- `marketProvider`
- `apiBaseUrl`
- `supabaseUrl`
- `supabaseAnonKey`
- `upstoxAccessToken` or Kite keys
- `eas.projectId`

## What to wire next
- `/quotes` backend endpoint
- `/candles` backend endpoint
- real auth backend
- push-trigger backend

## SDK 54 update

This copy has been updated for Expo SDK 54.

Key versions:
- expo: ~54.0.0
- react-native: 0.81.0
- react: 19.1.0

Recommended after extracting:
```bash
npm install
npx expo install --fix
npx expo-doctor
npx expo start
```
