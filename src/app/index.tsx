import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const audioSource = require('@/assets/audio/wiseman.mp3');

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0:00';
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');

  return `${minutes}:${remainingSeconds}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function HomeScreen() {
  const player = useAudioPlayer(audioSource, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [progressWidth, setProgressWidth] = useState(0);
  const [volume, setVolume] = useState(0.75);

  const duration = status.duration || 0;
  const currentTime = status.currentTime || 0;
  const progress = useMemo(() => {
    if (!duration) {
      return 0;
    }
    return clamp(currentTime / duration, 0, 1);
  }, [currentTime, duration]);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  const togglePlayback = async () => {
    if (status.playing) {
      player.pause();
      return;
    }

    if (status.didJustFinish || (duration > 0 && currentTime >= duration - 0.2)) {
      await player.seekTo(0);
    }

    player.play();
  };

  const restartTrack = async () => {
    await player.seekTo(0);
    player.play();
  };

  const jumpBy = async (seconds: number) => {
    if (!duration) {
      return;
    }

    await player.seekTo(clamp(currentTime + seconds, 0, duration));
  };

  const handleProgressLayout = (event: LayoutChangeEvent) => {
    setProgressWidth(event.nativeEvent.layout.width);
  };

  const handleSeek = async (event: GestureResponderEvent) => {
    if (!duration || !progressWidth) {
      return;
    }

    const ratio = clamp(event.nativeEvent.locationX / progressWidth, 0, 1);
    await player.seekTo(ratio * duration);
  };

  const adjustVolume = (amount: number) => {
    setVolume((current) => {
      const nextVolume = clamp(Number((current + amount).toFixed(2)), 0, 1);

      // expo-audio v57 exposes volume as a mutable native property.
      player.volume = nextVolume;

      return nextVolume;
    });
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.phone}>
          <View style={styles.dragHandle} />

          <View style={styles.cover}>
            <View style={styles.coverInset}>
              <Text style={styles.note}>♪</Text>
            </View>
          </View>

          <View style={styles.trackHeader}>
            <View style={styles.trackText}>
              <Text style={styles.title}>Wiseman</Text>
              <Text style={styles.artist}>Frank Ocean</Text>
            </View>
            <Pressable
              accessibilityLabel="More options"
              style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}>
              <Text style={styles.moreText}>•••</Text>
            </Pressable>
          </View>

          <View style={styles.progressSection}>
            <Pressable
              accessibilityLabel="Seek track"
              onLayout={handleProgressLayout}
              onPress={handleSeek}
              style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </Pressable>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>
          </View>

          <View style={styles.controls}>
            <Pressable
              accessibilityLabel="Back 10 seconds"
              onPress={() => jumpBy(-10)}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
              <Text style={styles.secondaryIcon}>‹‹</Text>
            </Pressable>

            <Pressable
              accessibilityLabel="Restart track"
              onPress={restartTrack}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
              <Text style={styles.secondaryIcon}>↺</Text>
            </Pressable>

            <Pressable
              accessibilityLabel={status.playing ? 'Pause' : 'Play'}
              disabled={!status.isLoaded}
              onPress={togglePlayback}
              style={({ pressed }) => [
                styles.playButton,
                (!status.isLoaded || pressed) && styles.playButtonDimmed,
              ]}>
              <Text style={styles.playIcon}>{status.playing ? 'Ⅱ' : '▶'}</Text>
            </Pressable>

            <Pressable
              accessibilityLabel="Forward 10 seconds"
              onPress={() => jumpBy(10)}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
              <Text style={styles.secondaryIcon}>››</Text>
            </Pressable>
          </View>

          <View style={styles.volumeSection}>
            <Pressable
              accessibilityLabel="Lower volume"
              onPress={() => adjustVolume(-0.1)}
              style={({ pressed }) => [styles.volumeButton, pressed && styles.pressed]}>
              <Text style={styles.volumeIcon}>−</Text>
            </Pressable>

            <View style={styles.volumeTrack}>
              <View style={[styles.volumeFill, { width: `${volume * 100}%` }]} />
            </View>

            <Pressable
              accessibilityLabel="Raise volume"
              onPress={() => adjustVolume(0.1)}
              style={({ pressed }) => [styles.volumeButton, pressed && styles.pressed]}>
              <Text style={styles.volumeIcon}>+</Text>
            </Pressable>
          </View>

          <View style={styles.bottomNav}>
            <Text style={styles.navItem}>♡</Text>
            <Text style={[styles.navItem, styles.navItemActive]}>♪</Text>
            <Text style={styles.navItem}>⌕</Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#eef3f6',
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  phone: {
    width: '100%',
    maxWidth: 420,
    minHeight: 680,
    borderRadius: 0,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 22,
    ...Platform.select({
      web: {
        boxShadow: '0 22px 34px rgba(106, 125, 138, 0.22)',
      },
      default: {
        shadowColor: '#6a7d8a',
        shadowOpacity: 0.22,
        shadowRadius: 34,
        shadowOffset: { width: 0, height: 22 },
        elevation: 10,
      },
    }),
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    backgroundColor: '#d6d9dc',
    marginBottom: 36,
  },
  cover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 34,
  },
  coverInset: {
    width: '82%',
    height: '82%',
    borderRadius: 8,
    backgroundColor: '#dfe2e7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    color: '#1e9ae8',
    fontSize: 156,
    lineHeight: 166,
    fontWeight: '700',
  },
  trackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 28,
  },
  trackText: {
    flex: 1,
  },
  title: {
    color: '#111827',
    fontSize: 30,
    fontWeight: '700',
  },
  artist: {
    color: '#1789c6',
    fontSize: 21,
    marginTop: 4,
  },
  moreButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dff2fb',
  },
  moreText: {
    color: '#1e9ae8',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0,
  },
  progressSection: {
    marginBottom: 28,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#1e9ae8',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  controls: {
    height: 88,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 26,
  },
  secondaryButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryIcon: {
    color: '#a9dff7',
    fontSize: 38,
    fontWeight: '800',
    lineHeight: 42,
  },
  playButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e9ae8',
    ...Platform.select({
      web: {
        boxShadow: '0 10px 18px rgba(30, 154, 232, 0.32)',
      },
      default: {
        shadowColor: '#1e9ae8',
        shadowOpacity: 0.32,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
        elevation: 7,
      },
    }),
  },
  playButtonDimmed: {
    opacity: 0.72,
  },
  playIcon: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 36,
    marginLeft: 3,
  },
  volumeSection: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 'auto',
  },
  volumeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#edf2f6',
  },
  volumeIcon: {
    color: '#94a3b8',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 24,
  },
  volumeTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e5e7eb',
    overflow: 'hidden',
  },
  volumeFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#7dbfe5',
  },
  bottomNav: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 18,
  },
  navItem: {
    width: 56,
    textAlign: 'center',
    color: '#d6dbe0',
    fontSize: 35,
    lineHeight: 42,
  },
  navItemActive: {
    color: '#1e9ae8',
  },
  pressed: {
    opacity: 0.64,
  },
});
