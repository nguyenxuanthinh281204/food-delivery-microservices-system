import React, { useState, useEffect, useRef } from "react";
import { 
  Activity, ArrowRight, Database, Mail, Server, Cpu, Layers, Terminal, 
  Code2, CheckCircle2, Copy, Check, RotateCcw, Play, Send, ExternalLink, 
  Shield, Zap, TrendingUp, Sparkles, Clock, CreditCard, AlertCircle, 
  Pizza, Flame, ChevronRight, Info, HelpCircle
} from "lucide-react";
import { SOURCE_FILES, SourceFile } from "./sourceCodeData";

interface OrderSimulation {
  id: string;
  items: string;
  price: number;
  email: string;
  timestamp: string;
  status: "REST_CALL" | "SAVE_DB" | "MQ_PUBLISH" | "PROCESS_PAYMENT" | "SENT_NOTIFICATION";
  traceId: string;
  spanIds: {
    httpPost: string;
    postgres: string;
    rabbitPub: string;
    rabbitSubPayment: string;
    redis: string;
    rabbitSubNotify: string;
    smtpMail: string;
  };
  duration: number; // total execution ms
}

interface LogEntry {
  timestamp: string;
  level: "INFO" | "DEBUG" | "WARN";
  service: "order-service" | "payment-service" | "notification-service" | "rabbitmq" | "postgres" | "redis";
  traceId: string;
  spanId: string;
  message: string;
}

export default function App() {
  // Application name & overview
  const [selectedTab, setSelectedTab] = useState<"jaeger" | "metrics" | "loki" | "code">("jaeger");
  const [selectedFile, setSelectedFile] = useState<SourceFile>(SOURCE_FILES[0]);
  const [copiedFileId, setCopiedFileId] = useState<string | null>(null);

  // Simulation parameters & state
  const [orders, setOrders] = useState<OrderSimulation[]>([
    {
      id: "ORD-1092",
      items: "🍣 Ultimate Sushi Deluxe",
      price: 24.99,
      email: "guest.user@gmail.com",
      timestamp: "10:35:01",
      status: "SENT_NOTIFICATION",
      traceId: "trace_5c12ef08b9cd4123",
      spanIds: {
        httpPost: "span_8fa21b",
        postgres: "span_17c603",
        rabbitPub: "span_ab1500",
        rabbitSubPayment: "span_3e66ff",
        redis: "span_bcdd02",
        rabbitSubNotify: "span_d9f109",
        smtpMail: "span_fa55ec"
      },
      duration: 354
    },
    {
      id: "ORD-1091",
      items: "🍜 Spicy Tonkotsu Ramen",
      price: 14.99,
      email: "ngxthinh271@gmail.com",
      timestamp: "10:32:45",
      status: "SENT_NOTIFICATION",
      traceId: "trace_8bfe0210065a44de",
      spanIds: {
        httpPost: "span_ef0111",
        postgres: "span_3910ff",
        rabbitPub: "span_b9da3a",
        rabbitSubPayment: "span_f7238a",
        redis: "span_4496cc",
        rabbitSubNotify: "span_cc5501",
        smtpMail: "span_66bdf2"
      },
      duration: 382
    }
  ]);

  const [activeTraceId, setActiveTraceId] = useState<string>("trace_5c12ef08b9cd4123");
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderSimulation | null>(null);

  // New order form fields
  const [formItems, setFormItems] = useState<string>("🍜 Spicy Tonkotsu Ramen");
  const [formPrice, setFormPrice] = useState<number>(14.99);
  const [formEmail, setFormEmail] = useState<string>("customer@gmail.com");

  // Logging storage
  const [logs, setLogs] = useState<LogEntry[]>([
    { timestamp: "10:32:45.102", level: "INFO", service: "order-service", traceId: "trace_8bfe0210065a44de", spanId: "span_ef0111", message: "Received HTTP POST request /api/orders. Payload: {items='🍜 Spicy Tonkotsu Ramen', price=14.99, customerEmail='ngxthinh271@gmail.com'}" },
    { timestamp: "10:32:45.242", level: "INFO", service: "order-service", traceId: "trace_8bfe0210065a44de", spanId: "span_3910ff", message: "Initializing transactional persist. Query: INSERT INTO food_orders (items, totalPrice, status) VALUES (?, ?, ?)" },
    { timestamp: "10:32:45.311", level: "DEBUG", service: "postgres", traceId: "trace_8bfe0210065a44de", spanId: "span_3910ff", message: "PostgreSQL: INSERT successful. Generated ID: 1091. Transaction committed in 12ms" },
    { timestamp: "10:32:45.340", level: "INFO", service: "order-service", traceId: "trace_8bfe0210065a44de", spanId: "span_b9da3a", message: "Publishing AMQP event containing JSON payload to DirectExchange 'food.delivery.exchange' with routing key 'order.created'" },
    { timestamp: "10:32:45.362", level: "INFO", service: "rabbitmq", traceId: "trace_8bfe0210065a44de", spanId: "span_b9da3a", message: "Exchange 'food.delivery.exchange' accepted event. Routing message to queue 'orders.queue'" },
    { timestamp: "10:32:45.412", level: "INFO", service: "payment-service", traceId: "trace_8bfe0210065a44de", spanId: "span_f7238a", message: "RabbitListener triggered. De-serialized 'order.created' event for Order ID 1091. Amount model: 14.99" },
    { timestamp: "10:32:45.485", level: "INFO", service: "payment-service", traceId: "trace_8bfe0210065a44de", spanId: "span_f7238a", message: "Contacting mock Visa gateway... connection timing: 42ms" },
    { timestamp: "10:32:45.540", level: "INFO", service: "payment-service", traceId: "trace_8bfe0210065a44de", spanId: "span_4496cc", message: "Writing transaction outcome status SUCCESS to Redis Cache. Key: 'payment:order:1091'" },
    { timestamp: "10:32:45.545", level: "DEBUG", service: "redis", traceId: "trace_8bfe0210065a44de", spanId: "span_4496cc", message: "Redis lettuce client output: OK" },
    { timestamp: "10:32:45.590", level: "INFO", service: "notification-service", traceId: "trace_8bfe0210065a44de", spanId: "span_cc5501", message: "RabbitListener triggered on target queue 'orders.queue'. Initiating notification dispatch sequence..." },
    { timestamp: "10:32:45.711", level: "INFO", service: "notification-service", traceId: "trace_8bfe0210065a44de", spanId: "span_66bdf2", message: "SMTP Server connection opened to secure SSL relay. Dispatching email confirmations to: ngxthinh271@gmail.com" },
    { timestamp: "10:32:45.720", level: "INFO", service: "notification-service", traceId: "trace_8bfe0210065a44de", spanId: "span_66bdf2", message: "📧 SIMULATED DISPATCH SUCCESSFUL! Subject: Order Confirmation #1091 delivered cleanly" }
  ]);

  const [activeLogFilter, setActiveLogFilter] = useState<string>("all");

  // Dynamic system-wide metric levels
  const [metrics, setMetrics] = useState({
    orderCpu: 1.2,
    orderMem: 184, // MB
    paymentCpu: 0.8,
    paymentMem: 162,
    notifyCpu: 0.5,
    notifyMem: 145,
    reqPerSecond: 1.5,
    rabbitmqQueue: 0,
    pgConnections: 4,
    redisKeys: 2
  });

  // Flow animation controller variables
  const [animatingStep, setAnimatingStep] = useState<number>(-1);
  const [simulatingOrderId, setSimulatingOrderId] = useState<string | null>(null);

  // Auto metric tick simulations
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => {
        const isSpiking = animatingStep !== -1;
        const randomModifier = () => (Math.random() - 0.5) * 5;
        return {
          orderCpu: isSpiking ? 18.4 + Math.random() * 5 : Math.max(1.0, 1.2 + randomModifier() * 0.1),
          orderMem: Math.max(150, prev.orderMem + (Math.random() - 0.5) * 2),
          paymentCpu: isSpiking ? 12.8 + Math.random() * 4 : Math.max(0.5, 0.8 + randomModifier() * 0.05),
          paymentMem: Math.max(140, prev.paymentMem + (Math.random() - 0.5) * 1.5),
          notifyCpu: isSpiking ? 8.5 + Math.random() * 3 : Math.max(0.3, 0.5 + randomModifier() * 0.03),
          notifyMem: Math.max(130, prev.notifyMem + (Math.random() - 0.5) * 1),
          reqPerSecond: isSpiking ? 12.5 + Math.random() * 2 : Math.max(0.2, Math.abs(1.2 + Math.random() * 0.5)),
          rabbitmqQueue: isSpiking ? (animatingStep === 1 || animatingStep === 2 ? 1 : 0) : 0,
          pgConnections: prev.pgConnections,
          redisKeys: prev.redisKeys
        };
      });
    }, 1500);
    return () => clearInterval(interval);
  }, [animatingStep]);

  // Handle Order Placement Simulation
  const handlePlaceOrder = () => {
    if (animatingStep !== -1) return; // Prevent spamming concurrent animation
    
    const newOrderId = "ORD-" + Math.floor(1000 + Math.random() * 9000);
    const traceId = "trace_" + Math.random().toString(16).substr(2, 16);
    
    const spanIds = {
      httpPost: "span_" + Math.random().toString(16).substr(2, 6),
      postgres: "span_" + Math.random().toString(16).substr(2, 6),
      rabbitPub: "span_" + Math.random().toString(16).substr(2, 6),
      rabbitSubPayment: "span_" + Math.random().toString(16).substr(2, 6),
      redis: "span_" + Math.random().toString(16).substr(2, 6),
      rabbitSubNotify: "span_" + Math.random().toString(16).substr(2, 6),
      smtpMail: "span_" + Math.random().toString(16).substr(2, 6)
    };

    setSimulatingOrderId(newOrderId);
    setAnimatingStep(0);

    const formatTime = () => {
      const now = new Date();
      return now.toTimeString().split(" ")[0] + "." + String(now.getMilliseconds()).padStart(3, "0");
    };

    // Step-by-step logs and status propagation mapping:
    // Step 0: Http POST
    const log0: LogEntry = {
      timestamp: formatTime(),
      level: "INFO",
      service: "order-service",
      traceId,
      spanId: spanIds.httpPost,
      message: `Received incoming HTTP POST /api/orders request. Items: '${formItems}', User: '${formEmail}'`
    };
    setLogs(prev => [log0, ...prev]);

    // Delay timers to simulate distributed processing sequence
    setTimeout(() => {
      // Step 1: PG insert
      setAnimatingStep(1);
      const log1: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "order-service",
        traceId,
        spanId: spanIds.postgres,
        message: `Order DB transaction started. Saving metadata record to order_db.food_orders table.`
      };
      const log1b: LogEntry = {
        timestamp: formatTime(),
        level: "DEBUG",
        service: "postgres",
        traceId,
        spanId: spanIds.postgres,
        message: `query completed. INSERT INTO food_orders values(items='${formItems}', status='PENDING')`
      };
      setLogs(prev => [log1b, log1, ...prev]);
    }, 800);

    setTimeout(() => {
      // Step 2: RabbitMQ Publish
      setAnimatingStep(2);
      const log2: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "order-service",
        traceId,
        spanId: spanIds.rabbitPub,
        message: `Order model persisted. Publishing order.created event message packet structure inside RabbitMQ Broker.`
      };
      const log2b: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "rabbitmq",
        traceId,
        spanId: spanIds.rabbitPub,
        message: `Binding rules verified. Pushing event JSON record to target queues.`
      };
      setLogs(prev => [log2b, log2, ...prev]);
    }, 1600);

    setTimeout(() => {
      // Step 3: Payment process & Redis write
      setAnimatingStep(3);
      const log3: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "payment-service",
        traceId,
        spanId: spanIds.rabbitSubPayment,
        message: `Consumer received event. Processing virtual credit authentication for Order: ${newOrderId}`
      };
      const log3b: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "payment-service",
        traceId,
        spanId: spanIds.redis,
        message: `Authentication succeeded. Caching transaction state to high-speed Redis server.`
      };
      const log3c: LogEntry = {
        timestamp: formatTime(),
        level: "DEBUG",
        service: "redis",
        traceId,
        spanId: spanIds.redis,
        message: `Redis connection pooling approved. State key 'payment:order:${newOrderId}' saved successfully.`
      };
      setLogs(prev => [log3c, log3b, log3, ...prev]);
    }, 2400);

    setTimeout(() => {
      // Step 4: Notification consumer & dispatch
      setAnimatingStep(4);
      const log4: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "notification-service",
        traceId,
        spanId: spanIds.rabbitSubNotify,
        message: `Consumer triggered. Rendering client invoice template layout content.`
      };
      const log4b: LogEntry = {
        timestamp: formatTime(),
        level: "INFO",
        service: "notification-service",
        traceId,
        spanId: spanIds.smtpMail,
        message: `📧 Gửi email thành công tới hòm thư khách hàng: ${formEmail}`
      };
      setLogs(prev => [log4b, log4, ...prev]);

      // Simulation finishes
      const newOrder: OrderSimulation = {
        id: newOrderId,
        items: formItems,
        price: formPrice,
        email: formEmail,
        timestamp: new Date().toTimeString().split(" ")[0],
        status: "SENT_NOTIFICATION",
        traceId,
        spanIds,
        duration: Math.floor(320 + Math.random() * 70)
      };

      setOrders(prev => [newOrder, ...prev]);
      setActiveTraceId(traceId);
      setAnimatingStep(-1);
      setSimulatingOrderId(null);
      setMetrics(prev => ({
        ...prev,
        redisKeys: prev.redisKeys + 1
      }));
    }, 3200);
  };

  const currentOrderForTrace = orders.find(o => o.traceId === activeTraceId) || orders[0];

  const handleCopyCode = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFileId(id);
    setTimeout(() => setCopiedFileId(null), 2000);
  };

  const getLogsFiltered = () => {
    if (activeLogFilter === "all") return logs;
    return logs.filter(l => l.service === activeLogFilter);
  };

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-gray-400 flex flex-col font-sans p-3 selection:bg-cyan-500 selection:text-black">
      
      {/* HEADER SECTION - HIGH DENSITY Obsidian Theme */}
      <header className="flex flex-col md:flex-row justify-between items-center bg-[#15171C] border border-gray-800 rounded-lg p-3 mb-3 shrink-0 gap-3">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-[#1C1F26] px-3 py-1.5 rounded border border-gray-750">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-xs font-mono font-extrabold text-gray-100">SYSTEM ACTIVE: ONLINE</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-gray-200 font-mono uppercase">
                Food Delivery Microservices Observability
              </h1>
              <span className="px-2 py-0.5 bg-blue-600/20 border border-blue-500/50 rounded text-[9px] text-blue-300 uppercase font-black tracking-wider">
                Agentic-Dev-Mode
              </span>
            </div>
            <p className="text-[10px] font-mono tracking-tighter text-gray-500 uppercase">/ project-food-delivery / observability-stack</p>
          </div>
        </div>

        {/* Micro Services Status Badges & Metrics */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-6 w-full md:w-auto mt-1 md:mt-0">
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span className="text-gray-600 uppercase font-bold text-[9px]">Topology state:</span>
            <span className="flex items-center gap-1 bg-[#1C1F26] px-2 py-1 rounded border border-gray-800 text-gray-300">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span> UI:3000
            </span>
            <span className="flex items-center gap-1 bg-[#1C1F26] px-2 py-1 rounded border border-gray-800 text-gray-300">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span> Order:8081
            </span>
            <span className="flex items-center gap-1 bg-[#1C1F26] px-2 py-1 rounded border border-gray-800 text-gray-300">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span> Pay:8082
            </span>
          </div>

          <div className="flex gap-4 border-l border-gray-800 pl-4">
            <div className="text-right">
              <div className="text-[9px] uppercase text-gray-500 font-bold">Global Latency</div>
              <div className="text-xs font-mono text-emerald-400 font-bold">42ms <span className="text-[9px] text-gray-600">avg</span></div>
            </div>
            <div className="text-right">
              <div className="text-[9px] uppercase text-gray-500 font-bold">Throughput</div>
              <div className="text-xs font-mono text-blue-400 font-bold">{(metrics.reqPerSecond).toFixed(1)}k <span className="text-[9px] text-gray-600 font-normal">req/s</span></div>
            </div>
          </div>
        </div>
      </header>

      {/* CORE CONTENT LAYOUT - HIGH DENSITY 12-COL GRID WITH GAP-3 */}
      <main className="flex-1 p-1 grid grid-cols-1 xl:grid-cols-12 gap-3 max-w-[1024px] mx-auto w-full">
        
        {/* LEFT COLUMN: CLIENT SANDBOX PANEL (xl:col-span-4) */}
        <div className="xl:col-span-4 flex flex-col gap-3">
          
          {/* Section: Place Food Order - Compact Layout */}
          <section className="bg-[#15171C] rounded-lg border border-gray-800 p-3 flex flex-col gap-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-cyan-500/5">
              <Pizza className="h-12 w-12" />
            </div>
            
            <div className="flex items-center gap-2 border-b border-gray-800/80 pb-2">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <h2 className="text-[11px] font-bold text-gray-100 uppercase tracking-tight">
                Client Simulation Terminal
              </h2>
            </div>
            <p className="text-[10px] text-gray-500 -mt-1 font-mono uppercase">
              Trigger simulated HTTP Requests to Order-Service
            </p>
 
            <div className="space-y-3 mt-1">
              {/* Food dropdown selection */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 font-mono">Select Meal Item</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => { setFormItems("🍜 Spicy Tonkotsu Ramen"); setFormPrice(14.99); }}
                    className={`p-2 rounded text-left border flex flex-col transition cursor-pointer text-[10px] ${formItems.includes("Ramen") ? "bg-cyan-500/10 border-cyan-500 text-cyan-300" : "bg-[#1C1F26] border-gray-700/60 text-gray-400 hover:border-gray-500"}`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      <Flame className="h-3 w-3 text-red-400" /> Ramen Cay
                    </span>
                    <span className="text-[9px] text-gray-500 mt-0.5">$14.99</span>
                  </button>
                  <button 
                    onClick={() => { setFormItems("🍣 Ultimate Sushi Deluxe"); setFormPrice(24.99); }}
                    className={`p-2 rounded text-left border flex flex-col transition cursor-pointer text-[10px] ${formItems.includes("Sushi") ? "bg-cyan-500/10 border-cyan-500 text-cyan-300" : "bg-[#1C1F26] border-gray-700/60 text-gray-400 hover:border-gray-500"}`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      🍣 Sushi Deluxe
                    </span>
                    <span className="text-[9px] text-gray-500 mt-0.5">$24.99</span>
                  </button>
                  <button 
                    onClick={() => { setFormItems("🍕 Wood-fired Margherita"); setFormPrice(12.50); }}
                    className={`p-2 rounded text-left border flex flex-col transition cursor-pointer text-[10px] ${formItems.includes("Margherita") ? "bg-cyan-500/10 border-cyan-500 text-cyan-300" : "bg-[#1C1F26] border-gray-700/60 text-gray-400 hover:border-gray-500"}`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      🍕 Pizza Mộc
                    </span>
                    <span className="text-[9px] text-gray-500 mt-0.5">$12.50</span>
                  </button>
                  <button 
                    onClick={() => { setFormItems("🍵 Iced Matcha Oat Latte"); setFormPrice(5.50); }}
                    className={`p-2 rounded text-left border flex flex-col transition cursor-pointer text-[10px] ${formItems.includes("Latte") ? "bg-cyan-500/10 border-cyan-500 text-cyan-300" : "bg-[#1C1F26] border-gray-700/60 text-gray-400 hover:border-gray-500"}`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      🍵 Matcha Latte
                    </span>
                    <span className="text-[9px] text-gray-500 mt-0.5">$5.50</span>
                  </button>
                </div>
              </div>
 
              {/* Customer email input */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 font-mono">Invoice Recipient Email</label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2 h-3.5 w-3.5 text-gray-500" />
                  <input 
                    type="email" 
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full bg-[#1C1F26] border border-gray-700/80 rounded py-1.5 pl-8 pr-3 text-[10px] font-mono text-gray-200 focus:outline-none focus:border-cyan-500 focus:bg-[#222630]"
                    placeholder="user@gmail.com"
                  />
                </div>
              </div>
 
              {/* Trigger button */}
              <button
                onClick={handlePlaceOrder}
                disabled={animatingStep !== -1}
                className="w-full bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/50 font-bold py-2 px-3 rounded text-[10px] flex items-center justify-center gap-2 uppercase tracking-wide cursor-pointer transition disabled:cursor-not-allowed"
              >
                {animatingStep !== -1 ? (
                  <>
                    <Activity className="h-3.5 w-3.5 animate-spin text-cyan-300" />
                    <span>Transmitting Microservice Flow ({Math.floor((animatingStep + 1) * 20)}%)...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Run Observability Simulation</span>
                  </>
                )}
              </button>
            </div>
          </section>
 
          {/* Section: Live Order Flow History */}
          <section className="bg-[#15171C] rounded-lg border border-gray-800 p-3 flex flex-col gap-3 flex-1">
            <div className="flex items-center justify-between border-b border-gray-800/80 pb-2">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-gray-500" />
                <h2 className="text-[11px] font-bold text-gray-400 uppercase font-mono">
                  ACTIVE DB ENTRIES
                </h2>
              </div>
              <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-mono px-2 py-0.5 rounded border border-emerald-500/20 font-bold uppercase">
                {orders.length} Records
              </span>
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[350px] pr-1 scrollbar-thin">
              {orders.map((o) => {
                const isActiveTrace = o.traceId === activeTraceId;
                return (
                  <div 
                    key={o.id}
                    onClick={() => {
                      setActiveTraceId(o.traceId);
                      setSelectedOrderDetails(o);
                    }}
                    className={`p-2.5 rounded border transition duration-150 cursor-pointer flex flex-col gap-1.5 ${isActiveTrace ? "bg-[#1C1F26] border-cyan-500 shadow-sm" : "bg-[#1C1F26]/60 border-gray-800/80 hover:border-gray-700"}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="font-bold text-gray-200">{o.id}</span>
                      <span className="text-gray-500">{o.timestamp}</span>
                    </div>

                    <div className="text-[11px] font-medium text-gray-300">
                      {o.items}
                    </div>

                    <div className="flex items-center justify-between text-[10px] mt-0.5 border-t border-gray-800/40 pt-1.5 text-gray-400 font-mono">
                      <span>Total: <span className="text-amber-400 font-bold">${o.price}</span></span>
                      
                      <div className="flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
                        <span className="text-[9px] text-emerald-400 font-bold uppercase">COMMITTED</span>
                      </div>
                    </div>

                    <div className="bg-[#0A0B0E] p-1 rounded text-[9px] font-mono text-left text-gray-500 flex items-center justify-between border border-gray-800/60">
                      <span>trace: <span className="text-gray-400">{o.traceId.substring(0, 11)}...</span></span>
                      <span className="text-cyan-400 flex items-center gap-0.5 text-[8px] hover:underline font-bold uppercase">
                        Select Trace <ChevronRight className="h-2 w-2" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
             {/* MIDDLE COLUMN: ANIMATED SYSTEM TOPOLOGY (xl:col-span-8) */}
        <div className="xl:col-span-8 flex flex-col gap-3">
          
          {/* Microservices Topology diagram - Compact High Density styling */}
          <section className="bg-[#15171C] rounded-lg border border-gray-800 p-3 relative flex flex-col justify-between overflow-hidden min-h-[380px]">
            <div className="flex justify-between items-center mb-3 border-b border-gray-800 pb-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-400" />
                <div>
                  <h3 className="text-[11px] font-bold text-gray-400 font-mono uppercase tracking-tight">
                    Microservices Topology Diagram
                  </h3>
                  <p className="text-[9px] text-gray-550 font-mono uppercase">
                    System Interconnection: Synchronous REST vs Asynchronous AMQP Queuing
                  </p>
                </div>
              </div>
              <div className="text-[9px] flex gap-3 text-gray-500 font-mono">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-cyan-400 inline-block"></span> REST API
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-0.5 border-t border-dashed border-purple-400 inline-block"></span> AMQP Queue
                </div>
              </div>
            </div>

            {/* Topology Diagram Container */}
            <div className="relative w-full h-[250px] bg-[#0A0B0E] border border-gray-850 rounded flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-radial from-cyan-950/5 via-transparent to-transparent opacity-60"></div>
              
              {/* Background Connector Grid Lines (SVGs) */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-current">
                {/* Path 1: Client -> Order Service */}
                <path d="M 120 120 L 260 120" stroke="#06b6d4" strokeWidth="2" fill="none" opacity={animatingStep === 0 ? "1" : "0.3"} className={animatingStep === 0 ? "stroke-cyan-400" : ""} />
                
                {/* Path 2: Order Service -> Postgres */}
                <path d="M 330 120 L 330 55 L 430 55" stroke="#fbbf24" strokeWidth="1.5" fill="none" opacity={animatingStep === 1 ? "1" : "0.2"} />
                
                {/* Path 3: Order Service -> RabbitMQ */}
                <path d="M 400 120 L 490 120" stroke="#c084fc" strokeWidth="2" fill="none" opacity={animatingStep === 2 ? "1" : "0.3"} />
                
                {/* Path 4: RabbitMQ -> Payment Service */}
                <path d="M 570 120 L 610 120 L 610 60 L 690 60" stroke="#c084fc" strokeWidth="2" strokeDasharray="4,3" fill="none" opacity={animatingStep === 3 ? "1" : "0.2"} />
                
                {/* Path 5: Payment Service -> Redis */}
                <path d="M 830 60 L 880 60" stroke="#fbbf24" strokeWidth="1.5" fill="none" opacity={animatingStep === 3 ? "1" : "0.2"} />
                
                {/* Path 6: RabbitMQ -> Notification Service */}
                <path d="M 570 120 L 610 120 L 610 180 L 690 180" stroke="#c084fc" strokeWidth="2" strokeDasharray="4,3" fill="none" opacity={animatingStep === 4 ? "1" : "0.2"} />

                {/* Animated Flying Packet Dots */}
                {animatingStep === 0 && (
                  <circle cx="0" cy="0" r="3.5" fill="#22d3ee" className="shadow-lg shadow-cyan-400">
                    <animateTransform attributeName="transform" type="translate" from="120 120" to="260 120" dur="0.8s" repeatCount="indefinite" />
                  </circle>
                )}
                {animatingStep === 1 && (
                  <circle cx="0" cy="0" r="3" fill="#fbbf24">
                    <animateTransform attributeName="transform" type="translate" from="330 120" to="430 55" dur="0.8s" repeatCount="indefinite" />
                  </circle>
                )}
                {animatingStep === 2 && (
                  <circle cx="0" cy="0" r="3.5" fill="#c084fc">
                    <animateTransform attributeName="transform" type="translate" from="400 120" to="490 120" dur="0.8s" repeatCount="indefinite" />
                  </circle>
                )}
                {animatingStep === 3 && (
                  <>
                    <circle cx="0" cy="0" r="3.5" fill="#c084fc">
                      <animateTransform attributeName="transform" type="translate" from="570 120" to="690 60" dur="0.8s" repeatCount="indefinite" />
                    </circle>
                    <circle cx="0" cy="0" r="3" fill="#fbbf24">
                      <animateTransform attributeName="transform" type="translate" from="830 60" to="880 60" dur="0.8s" repeatCount="indefinite" />
                    </circle>
                  </>
                )}
                {animatingStep === 4 && (
                  <circle cx="0" cy="0" r="3.5" fill="#f43f5e">
                    <animateTransform attributeName="transform" type="translate" from="570 120" to="690 180" dur="0.8s" repeatCount="indefinite" />
                  </circle>
                )}
              </svg>

              {/* NODE 1: REACT FRONTEND (Client) */}
              <div className="absolute left-6 top-[90px] flex flex-col items-center group/node">
                <div className={`p-2.5 rounded border flex items-center justify-center transition-all duration-300 relative ${animatingStep === 0 ? "bg-cyan-500/10 border-cyan-400 scale-105" : "bg-[#1C1F26] border-gray-700 hover:border-gray-500"}`}>
                  <Cpu className={`h-5 w-5 ${animatingStep === 0 ? "text-cyan-400" : "text-gray-400"}`} />
                  {animatingStep === 0 && <span className="absolute -top-1 -right-1 flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span></span>}
                </div>
                <span className="text-[9px] font-mono tracking-tight font-bold mt-1 text-gray-300">React_UI</span>
                <span className="text-[8px] font-mono text-gray-600">Port 3000</span>
                
                {/* Node Tooltip Info */}
                <div className="absolute bottom-12 opacity-0 group-hover/node:opacity-100 transition duration-150 pointer-events-none bg-[#15171C] border border-gray-750 rounded p-2 z-20 w-40 shadow-xl text-left">
                  <h4 className="text-[10px] font-bold text-gray-100 font-mono mb-0.5">Vite HTML5 App</h4>
                  <p className="text-[9px] text-gray-500 leading-tight">Sync HTTP Requests with telemetry tracing header context.</p>
                </div>
              </div>

              {/* NODE 2: ORDER SERVICE (JVM Spring Boot) */}
              <div className="absolute left-[245px] top-[85px] flex flex-col items-center group/node">
                <div className={`p-2.5 rounded border flex items-center justify-center transition ${animatingStep === 0 || animatingStep === 1 || animatingStep === 2 ? "bg-indigo-500/15 border-indigo-400 scale-105" : "bg-[#1C1F26] border-gray-700 hover:border-gray-500"}`}>
                  <Server className={`h-5 w-5 ${animatingStep === 0 || animatingStep === 1 || animatingStep === 2 ? "text-indigo-400" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] font-mono tracking-tight font-bold mt-1 text-gray-300">ORDER-SVC</span>
                <span className="text-[8px] font-mono text-gray-600">Port 8081</span>

                {/* Node Tooltip Info */}
                <div className="absolute bottom-14 opacity-0 group-hover/node:opacity-100 transition duration-150 pointer-events-none bg-[#15171C] border border-gray-750 rounded p-2.5 z-20 w-44 shadow-xl text-left">
                  <h4 className="text-[10px] font-bold text-gray-100 font-mono mb-1">JVM Spring Boot</h4>
                  <p className="text-[9px] text-gray-500 mb-1 leading-tight">Micrometer tracing & Prometheus actuator instrumentation.</p>
                  <span className="text-[8px] font-mono text-cyan-400">/actuator/prometheus</span>
                </div>
              </div>

              {/* SERVICE SUB-NODE: POSTGRESQL */}
              <div className="absolute left-[390px] top-[22px] flex flex-col items-center group/node">
                <div className={`p-2 rounded border flex items-center justify-center transition ${animatingStep === 1 ? "bg-yellow-500/15 border-yellow-400 scale-105" : "bg-[#1C1F26] border-gray-700"}`}>
                  <Database className="h-4.5 w-4.5 text-yellow-500" />
                </div>
                <span className="text-[9px] font-mono tracking-tight font-bold mt-0.5 text-gray-400">Postgres_DB</span>
                <span className="text-[8px] font-mono text-gray-600">Port 5432</span>

                {/* Node Tooltip Info */}
                <div className="absolute bottom-11 opacity-0 group-hover/node:opacity-100 transition duration-150 pointer-events-none bg-[#15171C] border border-gray-750 rounded p-2 z-20 w-32 shadow-xl text-left">
                  <h4 className="text-[9px] font-bold text-gray-100 font-mono mb-0.5">postgres_db</h4>
                  <p className="text-[8px] text-gray-500">Persistent metadata table.</p>
                </div>
              </div>

              {/* NODE 3: RABBITMQ MESSAGE BROKER */}
              <div className="absolute left-[475px] top-[95px] flex flex-col items-center group/node font-mono">
                <div className={`p-2.5 rounded-full border flex items-center justify-center transition-all ${animatingStep === 2 ? "bg-purple-500/15 border-purple-400 animate-pulse scale-105" : "bg-[#1C1F26] border-gray-700"}`}>
                  <Zap className={`h-4 w-4 ${animatingStep === 2 ? "text-purple-400" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] tracking-tight font-bold mt-1 text-purple-300">RABBITMQ</span>
                <span className="text-[8px] text-purple-600">Port 5672</span>

                {/* Node Tooltip Info */}
                <div className="absolute bottom-12 opacity-0 group-hover/node:opacity-100 transition duration-150 pointer-events-none bg-[#15171C] border border-gray-750 rounded p-2 z-20 w-40 shadow-xl text-left">
                  <h4 className="text-[10px] font-bold text-gray-100 mb-0.5">AMQP Message Broker</h4>
                  <p className="text-[9px] text-gray-500 leading-tight">Decoupled fanout exchange routing to multiple consumers.</p>
                </div>
              </div>

              {/* NODE 4: PAYMENT SERVICE (Spring Boot 8082) */}
              <div className="absolute left-[670px] top-[24px] flex flex-col items-center group/node">
                <div className={`p-2.5 rounded border flex items-center justify-center transition ${animatingStep === 3 ? "bg-cyan-500/10 border-cyan-400" : "bg-[#1C1F26] border-gray-700 hover:border-gray-500"}`}>
                  <CreditCard className={`h-5 w-5 ${animatingStep === 3 ? "text-cyan-400 animate-bounce" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] font-mono tracking-tight font-bold mt-1 text-gray-300">PAY-SVC</span>
                <span className="text-[8px] font-mono text-gray-600">Port 8082</span>
              </div>

              {/* SERVICE SUB-NODE: REDIS CACHE */}
              <div className="absolute left-[835px] top-[24px] flex flex-col items-center group/node">
                <div className={`p-1.5 rounded border flex items-center justify-center transition ${animatingStep === 3 ? "bg-red-500/15 border-red-500 scale-105" : "bg-[#1C1F26] border-gray-700"}`}>
                  <Database className="h-4.5 w-4.5 text-red-400" />
                </div>
                <span className="text-[9px] font-mono tracking-tight font-bold mt-0.5 text-gray-400">REDIS</span>
                <span className="text-[8px] font-mono text-gray-600">Port 6379</span>
              </div>

              {/* NODE 5: NOTIFICATION SERVICE (Spring Boot 8083) */}
              <div className="absolute left-[670px] top-[152px] flex flex-col items-center group/node">
                <div className={`p-2.5 rounded border flex items-center justify-center transition ${animatingStep === 4 ? "bg-[#2D1F1F] border-red-900/60" : "bg-[#1C1F26] border-gray-700 hover:border-gray-500"}`}>
                  <Mail className={`h-5 w-5 ${animatingStep === 4 ? "text-red-450 animate-pulse" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] font-mono tracking-tight font-bold mt-1 text-gray-300">NOTIFY-SVC</span>
                <span className="text-[8px] font-mono text-gray-600">Port 8083</span>
              </div>

              {/* Status simulation progress overlay at bottom of the map */}
              <div className="absolute bottom-2 left-2 right-2 bg-[#1C1F26] border border-gray-800 rounded px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[9px] text-gray-450 font-mono">
                  <Info className="h-3.5 w-3.5 text-cyan-400" />
                  <span>
                    {animatingStep === -1 ? (
                      "SYSTEM IDLE. RUN THE SIMULATION FROM THE TERMINAL PANEL."
                    ) : animatingStep === 0 ? (
                      <span className="text-cyan-400 font-bold">STEP 1: [React Client] DISPATCHING HTTP POST API TRANSACTION CONTROLLER.</span>
                    ) : animatingStep === 1 ? (
                      <span className="text-yellow-400 font-bold">STEP 2: [Order-Service] INITIATING DATABASE JPA PERSIST TRANSACTION TO POSTGRESQL.</span>
                    ) : animatingStep === 2 ? (
                      <span className="text-purple-400 font-bold">STEP 3: [Order-Service] EMITTING OUTBOX AMQP BINARY STATE TO RABBITMQ EXCHANGE.</span>
                    ) : animatingStep === 3 ? (
                      <span className="text-cyan-300 font-bold">STEP 4: [Payment-Service] BROKER ROUTED INCOMING PACKET. TRANSACTION WRITTEN TO REDIS.</span>
                    ) : (
                      <span className="text-red-400 font-bold">STEP 5: [Notify-Service] CONSUMED EVENT. SMTP WORKER DISPATCHED HTML INVOICE PACKET.</span>
                    )}
                  </span>
                </div>
                {simulatingOrderId && (
                  <span className="text-[9px] font-mono text-gray-400 bg-[#0A0B0E] px-1.5 py-0.5 rounded border border-gray-800 font-bold">
                    ID: {simulatingOrderId}
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* TAB SYSTEM: JAEGER / METRICS / LOKI / CODE */}
          <div className="bg-[#15171C] rounded-lg border border-gray-800 flex flex-col flex-1 shadow-lg overflow-hidden min-h-[500px]">
            
            {/* Tab selection bar */}
            <div className="flex border-b border-gray-800 bg-[#15171C] overflow-x-auto scrollbar-none font-mono text-[10px]">
              <button
                onClick={() => setSelectedTab("jaeger")}
                className={`px-4 py-3 font-bold flex items-center gap-2 border-b-2 transition uppercase shrink-0 cursor-pointer ${selectedTab === "jaeger" ? "border-cyan-500 bg-[#0A0B0E] text-cyan-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}
              >
                <Layers className="h-3.5 w-3.5" />
                Jaeger distributed Tracing
              </button>
              <button
                onClick={() => setSelectedTab("metrics")}
                className={`px-4 py-3 font-bold flex items-center gap-2 border-b-2 transition uppercase shrink-0 cursor-pointer ${selectedTab === "metrics" ? "border-cyan-500 bg-[#0A0B0E] text-cyan-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}
              >
                <Activity className="h-3.5 w-3.5" />
                Prometheus Grafana Metrics
              </button>
              <button
                onClick={() => setSelectedTab("loki")}
                className={`px-4 py-3 font-bold flex items-center gap-2 border-b-2 transition uppercase shrink-0 cursor-pointer ${selectedTab === "loki" ? "border-cyan-500 bg-[#0A0B0E] text-cyan-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}
              >
                <Terminal className="h-3.5 w-3.5" />
                Grafana Loki Logs
              </button>
              <button
                onClick={() => setSelectedTab("code")}
                className={`px-4 py-3 font-bold flex items-center gap-2 border-b-2 transition uppercase shrink-0 cursor-pointer ${selectedTab === "code" ? "border-cyan-500 bg-[#0A0B0E] text-cyan-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Mã Nguồn Chi Tiết (Project Files)
              </button>
            </div>
 
            {/* TAB CONTAINER BODY */}
            <div className="p-3.5 flex-1 flex flex-col bg-[#111317]">
              
              {/* TAB 1: JAEGER DISTRIBUTED TRACING */}
              {selectedTab === "jaeger" && (
                <div className="flex flex-col gap-3 flex-1">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-gray-800 pb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                        <h4 className="text-[10px] font-bold text-gray-400 font-mono uppercase">Jaeger Distributed Latency Profile</h4>
                      </div>
                      <p className="text-[9px] text-gray-500 font-mono uppercase">
                        Real-time spans profiling. Check another request index inside simulated logs.
                      </p>
                    </div>
                    <div className="bg-[#0A0B0E] border border-gray-850 rounded px-2.5 py-1 text-[9px] font-mono text-gray-400">
                      Trace: <span className="text-cyan-400 font-bold">{activeTraceId}</span>
                    </div>
                  </div>

                  {/* Jaeger Distributed Trace Nested Timeline Graph */}
                  <div className="bg-[#0A0B0E] border border-gray-850 rounded p-3 flex flex-col gap-4 flex-1">
                    
                    {/* Header Grid details */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-[10px] border-b border-gray-850 pb-2.5 font-mono uppercase tracking-tight">
                      <div>
                        <span className="text-gray-500">ROOT SERVICE:</span>
                        <div className="text-gray-200 font-bold mt-0.5">order-service</div>
                      </div>
                      <div>
                        <span className="text-gray-500">HTTP ENDPOINT:</span>
                        <div className="text-cyan-400 font-bold mt-0.5">POST /api/orders</div>
                      </div>
                      <div>
                        <span className="text-gray-500">TOTAL SPANS:</span>
                        <div className="text-gray-200 font-bold mt-0.5">7 Spans</div>
                      </div>
                      <div>
                        <span className="text-gray-500">ROOT LATENCY:</span>
                        <div className="text-amber-400 font-bold mt-0.5">{currentOrderForTrace.duration} ms</div>
                      </div>
                    </div>

                    {/* Timeline visualization */}
                    <div className="space-y-3">
                      
                      {/* Grid rulers for trace timings */}
                      <div className="flex justify-between text-[8px] font-mono text-gray-600 border-b border-gray-850/60 pb-1 relative select-none">
                        <span>0ms</span>
                        <span>100ms</span>
                        <span>200ms</span>
                        <span>300ms</span>
                        <span>400ms</span>
                        <div className="absolute inset-y-0 left-1/4 border-l border-gray-850/30"></div>
                        <div className="absolute inset-y-0 left-2/4 border-l border-gray-850/30"></div>
                        <div className="absolute inset-y-0 left-3/4 border-l border-gray-850/30"></div>
                      </div>

                      {/* SPAN 1: HTTP POST ON FRONTEND */}
                      <div className="flex flex-col gap-0.5">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-cyan-400 font-bold flex items-center gap-1.5 shrink-0 w-44">
                            <span className="w-1.5 h-1.5 rounded-sm bg-cyan-400 inline-block shrink-0"></span>
                            Client: HTTP POST
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.httpPost}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[0%] w-[100%] bg-cyan-600/20 border-r border-cyan-400/50 flex items-center pl-2">
                            <span className="text-[8.5px] font-mono text-cyan-300">/api/orders - {currentOrderForTrace.duration}ms</span>
                          </div>
                        </div>
                      </div>

                      {/* SPAN 2: JVM CONTEXT REST METHOD */}
                      <div className="flex flex-col gap-0.5 pl-3">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-indigo-400 font-bold flex items-center gap-1.5 shrink-0 w-40">
                            <span className="w-1.5 h-1.5 rounded-sm bg-indigo-505 inline-block shrink-0"></span>
                            order-svc: createOrder
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.httpPost}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[5%] w-[88%] bg-indigo-600/20 border-r border-indigo-400/40 flex items-center pl-2">
                            <span className="text-[8.5px] font-mono text-indigo-300">controller.OrderController.createOrder - 310ms</span>
                          </div>
                        </div>
                      </div>

                      {/* SPAN 3: POSTGRESQL INSERT STATEMENT */}
                      <div className="flex flex-col gap-0.5 pl-6">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-yellow-550 font-bold flex items-center gap-1.5 shrink-0 w-36">
                            <span className="w-1.5 h-1.5 rounded-sm bg-yellow-500 inline-block shrink-0"></span>
                            db: postgres-jpa
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.postgres}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[8%] w-[18%] bg-yellow-500/15 border-r border-yellow-400/30 flex items-center pl-1.5">
                            <span className="text-[8.5px] font-mono text-yellow-300">INSERT - 64ms</span>
                          </div>
                        </div>
                      </div>

                      {/* SPAN 4: RABBITMQ PUBLISH PACKET */}
                      <div className="flex flex-col gap-0.5 pl-6">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-purple-400 font-bold flex items-center gap-1.5 shrink-0 w-36">
                            <span className="w-1.5 h-1.5 rounded-sm bg-purple-500 inline-block shrink-0"></span>
                            mq: pub order.created
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.rabbitPub}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[26%] w-[6%] bg-purple-500/20 border-r border-purple-400/30 flex items-center justify-center">
                            <span className="text-[8px] font-mono text-purple-300">20ms</span>
                          </div>
                        </div>
                      </div>

                      {/* SPAN 5: PAYMENT SERVICE CONSUMMER PROCESS */}
                      <div className="flex flex-col gap-0.5 pl-6">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-cyan-300 font-bold flex items-center gap-1.5 shrink-0 w-36">
                            <span className="w-1.5 h-1.5 rounded-sm bg-cyan-300 inline-block shrink-0"></span>
                            payment-svc: consume
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.rabbitSubPayment}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[34%] w-[58%] bg-cyan-500/10 border-r border-cyan-400/20 flex items-center pl-2">
                            <span className="text-[8.5px] font-mono text-cyan-300">processPayment - 200ms</span>
                          </div>
                        </div>
                      </div>

                      {/* SPAN 6: REDIS CACHE STORAGE */}
                      <div className="flex flex-col gap-0.5 pl-9">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-red-405 font-bold flex items-center gap-1.5 shrink-0 w-32">
                            <span className="w-1.5 h-1.5 rounded-sm bg-red-400 inline-block shrink-0"></span>
                            cache: redis SET
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.redis}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[82%] w-[8%] bg-red-500/15 border-r border-red-500/35 flex items-center justify-center">
                            <span className="text-[8px] font-mono text-red-300">28ms</span>
                          </div>
                        </div>
                      </div>

                      {/* SPAN 7: NOTIFICATION CONSUMER & MAIL DEV */}
                      <div className="flex flex-col gap-0.5 pl-6">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-emerald-400 font-bold flex items-center gap-1.5 shrink-0 w-36">
                            <span className="w-1.5 h-1.5 rounded-sm bg-emerald-500 inline-block shrink-0"></span>
                            notify-svc: consume
                          </span>
                          <span className="text-[9px] text-gray-550">{currentOrderForTrace.spanIds.rabbitSubNotify}</span>
                        </div>
                        <div className="h-4 bg-[#15171C] rounded border border-gray-800/40 relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 left-[34%] w-[42%] bg-emerald-500/10 border-r border-emerald-500/25 flex items-center pl-2">
                            <span className="text-[8.5px] font-mono text-emerald-300">sendInvoiceMail (SMTP Client) - 148ms</span>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PROMETHEUS & GRAFANA METRICS */}
              {selectedTab === "metrics" && (
                <div className="flex flex-col gap-4 flex-1">
                  <div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4.5 w-4.5 text-cyan-400" />
                      <h4 className="text-sm font-bold text-white">Prometheus + Grafana Live JVM Dashboard</h4>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Đo lường hiệu năng JVM trong thời gian thực. Bấm tăng requests bằng cách bấm đặt món ăn liên tục.
                    </p>
                  </div>

                  {/* 4 Custom SVG Line Graphs simulating Prometheus dashboard metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
                    
                    {/* PANEL A: JVM HEAP USAGE */}
                    <div className="bg-[#0b0f19] border border-gray-800 rounded-lg p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-bold text-gray-300">JVM Heap Memory Usage</span>
                        <span className="text-[11px] font-mono text-indigo-400 font-bold">{Math.round(metrics.orderMem)} MB / 512 MB</span>
                      </div>
                      {/* Metric lines visual SVGs */}
                      <div className="h-28 bg-gray-950/40 rounded border border-gray-900/60 flex items-end relative overflow-hidden">
                        <svg className="absolute inset-0 w-full h-full stroke-current">
                          <path 
                            d="M 0 80 Q 50 70 100 85 T 200 60 T 300 75 T 400 55 T 500 70" 
                            fill="none" 
                            stroke="#6366f1" 
                            strokeWidth="1.5" 
                            className="animate-pulse"
                          />
                        </svg>
                        <div className="absolute bottom-2 left-3 text-[9px] font-mono text-gray-500">Query: jvm_memory_used_bytes</div>
                      </div>
                    </div>

                    {/* PANEL B: HTTP REQUEST / SEC RATE */}
                    <div className="bg-[#0b0f19] border border-gray-800 rounded-lg p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-bold text-gray-300">HTTP REST Request Rate</span>
                        <span className="text-[11px] font-mono text-cyan-400 font-bold">{metrics.reqPerSecond.toFixed(2)} req/sec</span>
                      </div>
                      <div className="h-28 bg-gray-950/40 rounded border border-gray-900/60 flex items-end relative overflow-hidden">
                        <svg className="absolute inset-0 w-full h-full stroke-current">
                          {/* Draw spike wave if simulating order */}
                          <path 
                            d={animatingStep !== -1 ? "M 0 100 L 100 95 L 180 80 L 250 20 L 320 85 L 420 95" : "M 0 95 Q 80 92 160 96 T 320 93 T 420 95"} 
                            fill="none" 
                            stroke="#06b6d4" 
                            strokeWidth="1.8" 
                          />
                        </svg>
                        <div className="absolute bottom-2 left-3 text-[9px] font-mono text-gray-500">Query: rate(http_server_requests_seconds_count[1m])</div>
                      </div>
                    </div>

                    {/* PANEL C: CPU SYSTEM LOAD */}
                    <div className="bg-[#0b0f19] border border-gray-800 rounded-lg p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-bold text-gray-300">System CPU Utilization</span>
                        <span className="text-[11px] font-mono text-yellow-400 font-bold">avg {metrics.orderCpu.toFixed(1)}%</span>
                      </div>
                      <div className="h-28 bg-gray-950/40 rounded border border-gray-900/60 flex items-end relative overflow-hidden">
                        <svg className="absolute inset-0 w-full h-full stroke-current">
                          <path 
                            d={animatingStep !== -1 ? "M 0 100 L 120 70 Q 200 10 280 80 T 420 95" : "M 0 100 Q 50 99 100 100 T 200 98 T 320 99 T 420 100"} 
                            fill="none" 
                            stroke="#f59e0b" 
                            strokeWidth="1.5" 
                          />
                        </svg>
                        <div className="absolute bottom-2 left-3 text-[9px] font-mono text-gray-500">Query: system_cpu_usage</div>
                      </div>
                    </div>

                    {/* PANEL D: RABBITMQ MSG LENGTH */}
                    <div className="bg-[#0b0f19] border border-gray-800 rounded-lg p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-bold text-gray-300">Active RabbitMQ Queue Size</span>
                        <span className="text-[11px] font-mono text-purple-400 font-bold">{metrics.rabbitmqQueue} MSG</span>
                      </div>
                      <div className="h-28 bg-gray-950/40 rounded border border-gray-900/60 flex items-end relative overflow-hidden">
                        <svg className="absolute inset-0 w-full h-full stroke-current">
                          <path 
                            d={animatingStep === 2 || animatingStep === 3 ? "M 0 100 L 120 100 L 200 40 L 280 100 L 420 100" : "M 0 100 L 420 100"} 
                            fill="none" 
                            stroke="#a855f7" 
                            strokeWidth="2" 
                          />
                        </svg>
                        <div className="absolute bottom-2 left-3 text-[9px] font-mono text-gray-500">Query: rabbitmq_queue_messages['orders.queue']</div>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* TAB 3: GRAFANA LOKI LOGS TERMINAL */}
              {selectedTab === "loki" && (
                <div className="flex flex-col gap-4 flex-1">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-850 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Terminal className="h-4.5 w-4.5 text-cyan-400" />
                        <h4 className="text-sm font-bold text-white">Grafana Loki Structured JSON Log Engine</h4>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Lọc log phát sinh thời gian thực của từng dịch vụ. Mã Trace ID và Span ID hỗ trợ tìm kiếm gốc rễ lỗi (Root Cause Analysis).
                      </p>
                    </div>

                    {/* Logs Filter Filters */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button 
                        onClick={() => setActiveLogFilter("all")}
                        className={`px-2.5 py-1 rounded text-xs transition font-semibold cursor-pointer ${activeLogFilter === "all" ? "bg-gray-800 text-white border border-gray-700" : "text-gray-500 hover:text-white"}`}
                      >
                        Tất Cả
                      </button>
                      <button 
                        onClick={() => setActiveLogFilter("order-service")}
                        className={`px-2.5 py-1 rounded text-xs transition font-semibold cursor-pointer ${activeLogFilter === "order-service" ? "bg-indigo-550/30 text-indigo-200 border border-indigo-500/40" : "text-gray-500 hover:text-white"}`}
                      >
                        order-service
                      </button>
                      <button 
                        onClick={() => setActiveLogFilter("payment-service")}
                        className={`px-2.5 py-1 rounded text-xs transition font-semibold cursor-pointer ${activeLogFilter === "payment-service" ? "bg-cyan-550/30 text-cyan-200 border border-cyan-500/40" : "text-gray-500 hover:text-white"}`}
                      >
                        payment-service
                      </button>
                      <button 
                        onClick={() => setActiveLogFilter("notification-service")}
                        className={`px-2.5 py-1 rounded text-xs transition font-semibold cursor-pointer ${activeLogFilter === "notification-service" ? "bg-emerald-550/30 text-emerald-200 border border-emerald-500/40" : "text-gray-500 hover:text-white"}`}
                      >
                        notification-service
                      </button>
                      <button 
                        onClick={() => setActiveLogFilter("rabbitmq")}
                        className={`px-2.5 py-1 rounded text-xs transition font-semibold cursor-pointer ${activeLogFilter === "rabbitmq" ? "bg-purple-550/30 text-purple-200 border border-purple-500/40" : "text-gray-500 hover:text-white"}`}
                      >
                        rabbitmq
                      </button>
                    </div>
                  </div>

                  {/* Dark terminal viewer */}
                  <div className="bg-[#080b12] rounded-lg border border-gray-850 p-4 font-mono text-[11px] leading-relaxed flex flex-col gap-2 h-72 overflow-y-auto scrollbar-thin">
                    {getLogsFiltered().map((l, index) => {
                      const isError = l.level === "WARN";
                      const isDebug = l.level === "DEBUG";
                      
                      let serviceColor = "text-indigo-400";
                      if (l.service === "payment-service") serviceColor = "text-cyan-400";
                      else if (l.service === "notification-service") serviceColor = "text-emerald-400";
                      else if (l.service === "rabbitmq") serviceColor = "text-purple-400";
                      else if (l.service === "postgres") serviceColor = "text-yellow-500";
                      else if (l.service === "redis") serviceColor = "text-red-400";

                      return (
                        <div key={index} className="hover:bg-gray-900/50 py-0.5 rounded px-1 group border-l-2 border-transparent hover:border-cyan-500/30 transition-all">
                          <span className="text-gray-600 shrink-0">{l.timestamp}</span>{" "}
                          <span className={`font-bold ${isDebug ? "text-gray-500" : isError ? "text-red-400" : "text-blue-400"}`}>
                            [{l.level}]
                          </span>{" "}
                          <span className="text-gray-500">[</span>
                          <span className={`font-semibold ${serviceColor}`}>{l.service}</span>
                          <span className="text-gray-500">,</span>
                          <span className="text-orange-400/80 font-bold">{l.traceId.slice(0, 10)}...</span>
                          <span className="text-gray-500">,</span>
                          <span className="text-teal-400/80">{l.spanId}</span>
                          <span className="text-gray-500">]</span>{" "}
                          <span className="text-gray-300">{l.message}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: codebase explorer (Interactive source code browser) */}
              {selectedTab === "code" && (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 min-h-[420px]">
                  
                  {/* File tree browser sidebar */}
                  <div className="md:col-span-3 flex flex-col gap-2 bg-[#0b0f19] rounded-lg border border-gray-850 p-2 overflow-y-auto max-h-[420px]">
                    <span className="text-[10px] font-bold text-gray-500 px-2 py-1.5 uppercase tracking-wider block">
                      Cây Thư Mục Dự Án
                    </span>
                    <div className="space-y-1">
                      {SOURCE_FILES.map((f) => {
                        const isSelectedFile = f.name === selectedFile.name;
                        return (
                          <button 
                            key={f.name}
                            onClick={() => setSelectedFile(f)}
                            className={`w-full text-left px-2.5 py-2.5 rounded text-xs font-mono transition flex items-center justify-between cursor-pointer group ${isSelectedFile ? "bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-500 font-semibold" : "text-gray-400 hover:text-white hover:bg-gray-900/40"}`}
                          >
                            <span className="truncate pr-2">{f.name}</span>
                            <ChevronRight className={`h-3 w-3 shrink-0 ${isSelectedFile ? "text-cyan-400 translate-x-0.5" : "text-gray-600 group-hover:text-gray-400"} transition`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Code viewer window */}
                  <div className="md:col-span-9 flex flex-col gap-3">
                    
                    {/* Header bar controls of active file */}
                    <div className="bg-[#0b0f19] border border-gray-850 px-4 py-3 rounded-t-lg flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <code className="text-xs font-bold text-white font-mono">{selectedFile.path}</code>
                          <span className="text-[9px] bg-indigo-500/10 text-indigo-400 font-mono py-0.5 px-2 rounded-full uppercase border border-indigo-500/20">
                            {selectedFile.language}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-1">{selectedFile.description}</p>
                      </div>

                      <button
                        onClick={() => handleCopyCode(selectedFile.name, selectedFile.content)}
                        className="bg-gray-900 hover:bg-gray-850 text-gray-400 hover:text-white border border-gray-800 rounded px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition shrink-0 cursor-pointer"
                      >
                        {copiedFileId === selectedFile.name ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-green-400 animate-scale" />
                            <span className="text-green-400 font-mono">Đã Copy!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Pre-formatted code content with scrollable dark theme container */}
                    <div className="bg-[#080b12] border-x border-b border-gray-850 rounded-b-lg p-4 max-h-[340px] overflow-y-auto scrollbar-thin">
                      <pre className="font-mono text-[11px] text-left text-gray-300 leading-relaxed whitespace-pre font-mono">
                        <code>{selectedFile.content}</code>
                      </pre>
                    </div>
                  </div>

                </div>
              )}

            </div>
          </div>
        </div>

      </main>

      {/* FOOTER SECTION */}
      <footer className="border-t border-gray-800/80 bg-[#0c101d] px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        <div className="text-gray-400 flex items-center gap-1.5">
          <Shield className="h-4 w-4 text-cyan-400" />
          <span>Bản mẫu Microservices & Observability MVP được sản xuất bởi Agentic Engineer thành công.</span>
        </div>
        <div className="flex items-center gap-4 text-gray-400">
          <span className="hover:text-white transition cursor-help font-semibold flex items-center gap-1">
            <HelpCircle className="h-4 w-4 text-gray-500" /> Hướng dẫn chạy thử? Xem README.md
          </span>
          <span className="text-gray-700">|</span>
          <span className="text-gray-600 font-mono">Timezone UTC-7 (Phoenix)</span>
        </div>
      </footer>

    </div>
  );
}
