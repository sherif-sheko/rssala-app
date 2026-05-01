const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const workspaceRoot = path.resolve(__dirname, "../..");
const projectRoot = __dirname;

const config = getDefaultConfig(projectRoot);

// pnpm monorepo: Metro must watch workspace root so it can find packages
// from the shared .pnpm store (e.g. @expo/vector-icons font files).
config.watchFolders = [workspaceRoot];

// Resolver must look in both the artifact's local node_modules AND the
// workspace root's node_modules (where pnpm hoists shared deps).
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// Ensure Metro can follow pnpm symlinks to the content-addressable store.
config.resolver.unstable_enableSymlinks = true;

module.exports = config;
