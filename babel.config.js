module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Lets drizzle migrations be imported as strings: import m from './0000_x.sql'
      ['inline-import', { extensions: ['.sql'] }],
      // MUST be last (reanimated 4 / worklets)
      'react-native-worklets/plugin',
    ],
  };
};
