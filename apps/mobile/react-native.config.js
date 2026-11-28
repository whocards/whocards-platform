// iOS keeps its own time picker, and 5.0.13's iOS code no longer builds against React Native 0.88.
module.exports = {
  dependencies: {'react-native-date-picker': {platforms: {ios: null}}},
}
