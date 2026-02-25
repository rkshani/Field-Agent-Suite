import type { Express } from "express";
import { createServer, type Server } from "node:http";

const TCL_BASE = "https://www.hisaab.org/tclorder_apis/order_web_api_z.php";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/tcl/orders", async (req, res) => {
    try {
      const { employeeid } = req.query;
      if (!employeeid) return res.status(400).json({ error: "employeeid required" });

      const url = `${TCL_BASE}?get_my_orders=1&employeeid=${employeeid}`;
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: "Upstream API error" });
      }
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL orders proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
