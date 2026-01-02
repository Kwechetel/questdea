import { NextApiRequest, NextApiResponse } from "next";

// Simple test endpoint to verify webhook route is accessible
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    return res.status(200).json({
      message: "Webhook test endpoint is working!",
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      query: req.query,
    });
  }

  if (req.method === "POST") {
    return res.status(200).json({
      message: "Webhook test endpoint received POST",
      timestamp: new Date().toISOString(),
      body: req.body,
      headers: {
        "x-hub-signature-256": req.headers["x-hub-signature-256"] || "not present",
      },
    });
  }

  return res.status(405).json({ message: "Method not allowed" });
}

