const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// drizzle migrations are plain .sql files inlined by babel-plugin-inline-import
config.resolver.sourceExts.push('sql');

module.exports = config;
