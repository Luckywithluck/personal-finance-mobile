# Personal Finance & Expense Tracker Mobile App 💸

A modern, offline-first personal finance and expense tracker built with **React Native (Expo SDK 52)**, **TypeScript**, and **TanStack Query**. Designed with a focus on speed, typography, and visual balance.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React Native](https://img.shields.io/badge/React%20Native-0.76.9-61DAFB?logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-52.0.0-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?logo=typescript&logoColor=white)

---

## ✨ Features

- **🎯 50/50 Action Bar**: Quick-action bottom sheet with balanced 50% split targets:
  - **Set Budget**: Immediately assigns spending caps to categories with live progress indicators.
  - **Add Transaction**: Rapid numpad-first expense or income logging.
- **✨ Seamless Edge-to-Edge Swiping**: Fluid category navigation without visual scrollbar clutter.
- **📱 100% Offline-First Architecture**: Built-in AsyncStorage persistence engine that requires zero cloud dependency or login to use.
- **🌓 Dual High-Contrast Themes**:
  - **OLED Noir Dark Mode**: Deep `#000000` pitch black with restrained emerald (`#4CC38A`) and carmine (`#E5484D`).
  - **Balanced Light Mode**: High-contrast, accessible financial emerald (`#059669`) and crimson (`#DC2626`).
- **📊 Interactive Analytics & Graphs**: Monthly inflow vs. outflow bar charts, category breakdown rings, and cashflow metrics.
- **📄 Statement & PDF Export**: Export clean financial transaction statements directly from the device.
- **⚡ Native Android Build Support**: Standalone offline APK compilation ready with embedded JavaScript bundle.

---

## 🛠️ Tech Stack

- **Framework**: [Expo](https://expo.dev/) (SDK 52) with React Native 0.76.9
- **Routing**: [Expo Router v4](https://docs.expo.dev/router/introduction/) (File-based navigation)
- **Data & State**: [TanStack React Query v5](https://tanstack.com/query/latest) + Offline AsyncStorage
- **Icons & Styling**: [Lucide React Native](https://lucide.dev/) + Custom Design System
- **Haptics**: `expo-haptics` with safe fallback
- **Printing / PDF**: `expo-print` & `expo-sharing`

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- [Expo Go](https://expo.dev/go) app on your iOS/Android device (for development)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Luckywithluck/personal-finance-mobile.git
   cd personal-finance-mobile
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npx expo start
   ```

4. Run on your platform of choice:
   - Press `a` in the terminal to open in Android Emulator / connected device.
   - Press `w` to open the web version in your browser.
   - Scan the QR code using Expo Go on Android or the Camera app on iOS.

---

## 📦 Building Standalone APK Locally

To build a standalone debug APK without using EAS cloud queues:

```powershell
Set-Location "android"
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "C:\Users\lucky\AppData\Local\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
.\gradlew.bat assembleDebug --no-daemon
```

The compiled APK will be generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 📂 Project Structure

```
├── app/                  # Expo Router file-based screens
│   ├── (auth)/           # Authentication screens (login / register)
│   ├── (tabs)/           # Main bottom tabs (dashboard, transactions, analytics, profile)
│   └── _layout.tsx       # Root layout & providers
├── src/
│   ├── api/              # API clients & budget/transaction services
│   ├── components/       # Reusable UI components & features
│   │   ├── features/     # AddTransactionSheet, AddCategoryModal, GraphModal
│   │   ├── layout/       # AppleDockTabBar
│   │   └── ui/           # Buttons, Inputs, Cards, Badges
│   ├── context/          # AuthContext & ThemeContext
│   ├── storage/          # Local-first AsyncStorage database
│   ├── theme/            # Colors, spacing, typography palettes
│   └── utils/            # Formatters, category icons, haptics
├── android/              # Native Android project configuration
└── package.json
```

---

## 📄 License

This project is licensed under the MIT License.
