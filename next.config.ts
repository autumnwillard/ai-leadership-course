import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  // Lessons that moved to another module.
  redirects: async () =>
    ["08-shorten-claude-md", "09-share-claude-md"].map((slug) => ({
      source: `/m/u2-your-work-with-agents/${slug}`,
      destination: `/m/u3-scaling-yourself/${slug}`,
      permanent: false,
    })),
  serverExternalPackages: ["@libsql/client"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(nextConfig);
