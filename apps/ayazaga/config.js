// Optional settings for the web version of the campus app.
// Leave the token empty: the app then uses the lighter campus model in this folder
// and OpenStreetMap imagery, and nothing secret is published.
// Only if you want the full-resolution Cesium ion layers: create a NEW token in Cesium ion
// with the single scope "assets:read", limited to the campus assets and to the URL
// https://diyargt94.github.io, then paste it here. Never paste your default token.
window.GT94_CONFIG = { cesiumIonToken: "" };
