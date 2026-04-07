import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import HomeScreen from './src/screens/HomeScreen';
import LearningScreen from './src/screens/LearningScreen';
import useGraphLearning from './src/hooks/useGraphLearning';

export default function App() {
  const [screen, setScreen] = React.useState('home');

  const graphLearning = useGraphLearning();

  const handleStart = () => {
    const ready = graphLearning.generateGraphSession();
    if (ready) setScreen('learning');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {screen === 'home' ? (
        <HomeScreen
          equation={graphLearning.equation}
          setEquation={graphLearning.setEquation}
          onStart={handleStart}
          isLoading={graphLearning.isLoading}
        />
      ) : (
        <LearningScreen
          equation={graphLearning.equation}
          graphData={graphLearning.graphData}
          onBack={() => setScreen('home')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});