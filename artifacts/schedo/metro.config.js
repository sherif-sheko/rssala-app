const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const workspaceRoot = path.resolve(__dirname, "../..");
const projectRoot = __dirname;

const config = getDefaultConfig(projectRoot);

// pnpm monorepo: watch only the workspace-level node_modules so Metro can
// resolve packages from the shared .pnpm store. Watching the full workspace
// root causes crashes when Metro encounters broken symlinks in .local/ folders.
config.watchFolders = [
  path.resolve(workspaceRoot, "node_modules"),
];

// Resolver must look in both the artifact's local node_modules AND the
// workspace root's node_modules (where pnpm hoists shared deps).
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// Follow pnpm symlinks to the content-addressable store.
config.resolver.unstable_enableSymlinks = true;

module.exports = config;
