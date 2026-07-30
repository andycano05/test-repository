const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('otf');
config.resolver.assetExts.push('PNG', 'JPEG', 'JPG');
config.resolver.assetExts.push('glb', 'gltf', 'obj', 'mtl', 'fbx');

module.exports = config;
