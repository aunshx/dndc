/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export so the app can be deployed to Vercel (or any static host)
  // with no server runtime. Everything runs client-side.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
