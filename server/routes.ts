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

  app.get("/api/tcl/order-detail", async (req, res) => {
    try {
      const { orderid } = req.query;
      if (!orderid) return res.status(400).json({ error: "orderid required" });

      const attempts = [
        `${TCL_BASE}?get_order_items=1&orderid=${orderid}`,
        `${TCL_BASE}?get_single_order=1&orderid=${orderid}`,
        `${TCL_BASE}?get_order_detail=1&orderid=${orderid}`,
        `${TCL_BASE}?get_booking_items=1&bookingid=${orderid}`,
      ];

      for (const url of attempts) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            const text = await response.text();
            if (text && text.trim() !== "" && text.trim() !== "[]" && text.trim() !== "null") {
              try {
                const data = JSON.parse(text);
                if (Array.isArray(data) && data.length > 0) {
                  console.log(`Order detail found via: ${url}`);
                  return res.json(data);
                }
              } catch {
              }
            }
          }
        } catch {
        }
      }

      res.json([]);
    } catch (e: any) {
      console.error("TCL order-detail proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
