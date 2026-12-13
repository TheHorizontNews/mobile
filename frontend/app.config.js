// Expo merges app.json into config before evaluating this file.
module.exports = ({ config }) => {
  const eas = config.extra?.eas ?? {};
  const projectId = eas.projectId || process.env.EAS_BUILD_PROJECT_ID || process.env.EXPO_PROJECT_ID;
  const owner = config.owner || 'jeronimozps-team';

  // Local Expo development may run without EAS build variables.
  if (!projectId) return { ...config, owner };

  return {
    ...config,
    owner,
    extra: { ...config.extra, eas: { ...eas, projectId } },
  };
};
