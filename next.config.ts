import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 사진 파일명이 UUID라 내용이 바뀌지 않으므로 변환 결과를 31일간 보관
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
