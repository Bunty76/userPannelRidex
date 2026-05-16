module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?react-native|@react-native(-community)?|@react-navigation|react-redux|@reduxjs/toolkit|react-native-safe-area-context|react-native-screens|react-native-vector-icons)/',
  ],
};
