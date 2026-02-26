import type { Express } from "express";
import { createServer, type Server } from "node:http";

const TCL_BASE = "https://www.hisaab.org/tclorder_apis/order_web_api_z.php";
const TAJ_BASE = "https://www.hisaab.org/tclorder_apis/taj_api.php";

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

  app.get("/api/tcl/package-details", async (req, res) => {
    try {
      const { userid } = req.query;
      if (!userid) return res.status(400).json({ error: "userid required" });
      const url = `${TAJ_BASE}?getPackageDetails=1&userid=${userid}`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL package-details proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/package-details2", async (req, res) => {
    try {
      const { userid } = req.query;
      if (!userid) return res.status(400).json({ error: "userid required" });
      const url = `${TAJ_BASE}?getPackageDetails2=1&userid=${userid}`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL package-details2 proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/packages", async (req, res) => {
    try {
      const { userid } = req.query;
      if (!userid) return res.status(400).json({ error: "userid required" });
      const url = `${TAJ_BASE}?getPackages=1&userid=${userid}`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL packages proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/stores", async (_req, res) => {
    try {
      const url = `${TAJ_BASE}?getStore=1`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL stores proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/goods-agency", async (_req, res) => {
    try {
      const url = `${TCL_BASE}?get_goodsagency=1`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL goods-agency proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/parties", async (req, res) => {
    try {
      const { userid } = req.query;
      if (!userid) return res.status(400).json({ error: "userid required" });
      const url = `${TAJ_BASE}?getParty=1&userid=${userid}`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      res.setHeader("Content-Type", "application/json");
      if (response.body) {
        const reader = response.body.getReader();
        const pump = async () => {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(value);
          }
          res.end();
        };
        await pump();
      } else {
        const data = await response.text();
        res.send(data);
      }
    } catch (e: any) {
      console.error("TCL parties proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/items", async (req, res) => {
    try {
      const { userid } = req.query;
      if (!userid) return res.status(400).json({ error: "userid required" });
      const url = `${TAJ_BASE}?getItems=1&userid=${userid}`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL items proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/store-reorder", async (_req, res) => {
    try {
      const url = `${TAJ_BASE}?getitemstorereorder=1`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      res.setHeader("Content-Type", "application/json");
      if (response.body) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } else {
        res.send(await response.text());
      }
    } catch (e: any) {
      console.error("TCL store-reorder proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/stock-update", async (_req, res) => {
    try {
      const url = `${TAJ_BASE}?getstockupdate2=1`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      res.setHeader("Content-Type", "application/json");
      if (response.body) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } else {
        res.send(await response.text());
      }
    } catch (e: any) {
      console.error("TCL stock-update proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tcl/order-processing", async (req, res) => {
    try {
      const { userid, storeid } = req.query;
      if (!userid) return res.status(400).json({ error: "userid required" });
      if (!storeid) return res.status(400).json({ error: "storeid required" });
      const url = `https://www.hisaab.org/tclorder_apis/order_web_api_r1.php?team1fetchitemslistdata=1&userid=${userid}&ordersteam=1&storeid=${storeid}`;
      const response = await fetch(url);
      if (!response.ok) return res.status(response.status).json({ error: "Upstream API error" });
      const data = await response.json();
      res.json(data);
    } catch (e: any) {
      console.error("TCL order-processing proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/tcl/upload-order", async (req, res) => {
    try {
      const url = `${TAJ_BASE}?postOrderZ=1`;
      const body = req.body;

      const params = new URLSearchParams();
      if (body && typeof body === "object") {
        for (const [key, value] of Object.entries(body)) {
          if (value !== undefined && value !== null) {
            params.append(key, String(value));
          }
        }
      }

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        res.json(data);
      } catch {
        res.json({ status: "unknown", raw: text });
      }
    } catch (e: any) {
      console.error("TCL upload-order proxy error:", e.message);
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
