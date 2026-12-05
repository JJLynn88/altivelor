import type { Request, Response } from "express";
import { testConnection } from "../../db/client.js";

export default async function handler(_req: Request, res: Response) {
	const connected = await testConnection();
	res.status(connected ? 200 : 503).json({
		status: connected ? "ok" : "unavailable",
		database: connected ? "connected" : "unavailable",
		timestamp: new Date().toISOString(),
	});
}
