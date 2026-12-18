export default {
  output: process.env.BUILD_CONTAINER ? "standalone" : undefined,
  devIndicators: false,
  experimental: { cpus: 2 },
};
