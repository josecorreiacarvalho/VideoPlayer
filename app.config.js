module.exports = ({ config }) => {
  const isDev = process.env.VIDEOPLAYER_DEV === "1";

  return {
    ...config,

    name: isDev ? "MediaPlayer DEV" : "MediaPlayer",

    scheme: isDev ? "videoplayer-dev" : "videoplayer",

    icon: "./assets/images/mediaplayer-icon.png",

    android: {
      ...config.android,

      package: isDev
        ? "com.jcorreiacarvalho.videoplayer.dev"
        : "com.jcorreiacarvalho.videoplayer",

      adaptiveIcon: {
        backgroundColor: "#FFFFFF",
        foregroundImage: "./assets/images/mediaplayer-icon.png",
      },

      intentFilters: config.android.intentFilters,
    },
  };
};