export default {
  devIndicators: false,
  // Hosted builds use lexical and concept search without local ONNX weights.
  ...(process.env.VERCEL
    ? {
        outputFileTracingExcludes: {
          "/*": [
            "./.local/**",
            "./node_modules/onnxruntime-node/**",
            "./node_modules/onnxruntime-web/**",
            "./node_modules/@huggingface/transformers/**",
          ],
        },
      }
    : {}),
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "pg",
    "mcp-handler",
    "@modelcontextprotocol/sdk",
  ],
  experimental: { cpus: 2 },
};
