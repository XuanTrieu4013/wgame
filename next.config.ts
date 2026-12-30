import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*.js.br",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Content-Encoding", value: "br" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
          { key: "Vary", value: "Accept-Encoding" },
        ],
      },
      {
        source: "/:path*.wasm.br",
        headers: [
          { key: "Content-Type", value: "application/wasm" },
          { key: "Content-Encoding", value: "br" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
          { key: "Vary", value: "Accept-Encoding" },
        ],
      },
      {
        source: "/:path*.data.br",
        headers: [
          { key: "Content-Type", value: "application/octet-stream" },
          { key: "Content-Encoding", value: "br" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
          { key: "Vary", value: "Accept-Encoding" },
        ],
      },
      {
        source: "/:path*.js.gz",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Content-Encoding", value: "gzip" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
          { key: "Vary", value: "Accept-Encoding" },
        ],
      },
      {
        source: "/:path*.wasm.gz",
        headers: [
          { key: "Content-Type", value: "application/wasm" },
          { key: "Content-Encoding", value: "gzip" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
          { key: "Vary", value: "Accept-Encoding" },
        ],
      },
      {
        source: "/:path*.data.gz",
        headers: [
          { key: "Content-Type", value: "application/octet-stream" },
          { key: "Content-Encoding", value: "gzip" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable, no-transform" },
          { key: "Vary", value: "Accept-Encoding" },
        ],
      },
    ];
  },
};

export default nextConfig;
