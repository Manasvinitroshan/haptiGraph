# HaptiGraph

**Adaptive Haptic Graph Learning** - An iOS/Android app that teaches mathematical graph features through tactile feedback and machine learning.

![React Native](https://img.shields.io/badge/React%20Native-0.76.9-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0.4-blue.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)

## 🎯 Overview

HaptiGraph uses haptic feedback (vibrations) combined with reinforcement learning to help users understand mathematical functions through touch. The app adapts to user performance, providing personalized learning experiences that improve over time.

### Key Features

- **Graph Visualization**: Real-time rendering of mathematical functions
- **Haptic Feedback**: Tactile cues for graph features (peaks, valleys, zero crossings)
- **Adaptive Learning**: Machine learning adjusts difficulty based on user performance
- **Multi-platform**: Native iOS and Android support
- **Offline Operation**: No internet required for core functionality

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18
- React Native development environment
- iOS: Xcode 15+ (for iOS development)
- Android: Android Studio (for Android development)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/HaptiGraph.git
   cd HaptiGraph
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **iOS Setup** (macOS only)
   ```bash
   cd ios
   bundle install
   bundle exec pod install
   cd ..
   ```

4. **Start Metro bundler**
   ```bash
   npm start
   ```

5. **Run on device/simulator**
   ```bash
   # iOS
   npm run ios

   # Android
   npm run android
   ```

## 📱 Usage

1. **Enter an equation** in the home screen (e.g., `y = x^2 + 2x - 3`)
2. **Start learning** to begin the interactive session
3. **Feel the graph** through haptic feedback as you explore
4. **Complete trials** to see your learning summary and improvement

### Learning Flow

- **Input Phase**: Enter mathematical equations
- **Exploration Phase**: Touch and feel graph features with haptic cues
- **Learning Phase**: Complete 3 trials with adaptive difficulty
- **Summary Phase**: Review performance and learning progress

## 🏗️ Architecture

### Core Components

- **Graph Engine**: Parses and evaluates mathematical expressions
- **Haptic System**: Manages vibration patterns and feedback timing
- **Adaptive ML**: Reinforcement learning for personalized experiences
- **UI Framework**: React Native with custom components

### Key Files

```
src/
├── components/          # Reusable UI components
│   ├── GraphInput.js    # Equation input interface
│   ├── GraphVisualizer.js # Graph rendering
│   └── HapticController.js # Vibration management
├── screens/            # Main app screens
│   ├── HomeScreen.js   # Welcome and input
│   ├── LearningScreen.js # Interactive learning
│   └── SplashScreen.js # App loading
├── services/           # External integrations
├── utils/              # Helper functions
└── ml/                 # Machine learning logic
    ├── adaptiveEngine.js # Learning adaptation
    ├── banditModel.js    # Decision making
    └── rewardModel.js    # Performance evaluation
```

## 🔧 Development

### Available Scripts

- `npm start` - Start Metro bundler
- `npm run ios` - Run on iOS simulator
- `npm run android` - Run on Android emulator
- `npm test` - Run test suite
- `npm run lint` - Check code style

### Testing

```bash
npm test
```

### Code Style

This project uses ESLint and Prettier for code formatting. Run linting:

```bash
npm run lint
```

## 📊 Machine Learning

The app uses a multi-armed bandit algorithm to adapt haptic feedback intensity based on user performance:

- **State Space**: Graph features (slope, curvature)
- **Actions**: Haptic intensity levels
- **Rewards**: User accuracy and confidence scores
- **Learning**: Q-learning with epsilon-greedy exploration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- React Native community
- Mathematical visualization research
- Haptic feedback technology
- Reinforcement learning principles

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
