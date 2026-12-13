module.exports = ({ config }) => {
  const isDev = process.env.VIDEOPLAYER_DEV === "1";

  return {
    ...config,

    name: isDev ? "VideoPlayer DEV" : "VideoPlayer",

    scheme: isDev ? "videoplayer-dev" : "videoplayer",

    android: {
      ...config.android,

      package: isDev
        ? "com.jcorreiacarvalho.videoplayer.dev"
        : "com.jcorreiacarvalho.videoplayer",

      intentFilters: isDev
        ? []
        : config.android.intentFilters,
    },
  };
};