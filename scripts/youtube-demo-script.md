# 📹 **YouTube Demo Script - Crypto Order Execution Engine**

## **Demo Overview (1-2 minutes)**
Show the complete order execution flow with real-time WebSocket updates

---

## **🎬 Script & Scenes**

### **Scene 1: Introduction (15 seconds)**
```
"Hi! This is my crypto order execution engine - a mini DEX aggregator 
that finds the best prices across Raydium and Meteora, executes trades, 
and provides real-time updates via WebSocket."
```

**Screen**: Show the project structure in VS Code

---

### **Scene 2: Server Startup (15 seconds)**
```
"Let me start the server and show you how it works."
```

**Commands to show**:
```bash
npm run dev
```

**Screen**: Terminal showing server starting, Redis/Database connections

---

### **Scene 3: API Testing with Postman (30 seconds)**
```
"I'll submit 5 concurrent orders using Postman to test the queue system."
```

**Actions**:
1. Open Postman with the crypto-order-engine collection
2. Show the market order request body
3. Submit 5 orders rapidly (click send 5 times quickly)
4. Show the order IDs being returned

**Screen**: Postman interface, requests being sent, responses with order IDs

---

### **Scene 4: WebSocket Real-time Updates (30 seconds)**
```
"Now watch the real-time updates as the orders get processed through 
the queue system and DEX routing."
```

**Actions**:
1. Open browser WebSocket connection (or WebSocket testing tool)
2. Connect to `ws://localhost:3000/ws`
3. Show live order status updates flowing in real-time:
   - pending → routing → building → submitted → confirmed

**Screen**: WebSocket messages showing order progression for all 5 orders

---

### **Scene 5: DEX Routing Decision (15 seconds)**  
```
"The engine compares prices from Raydium and Meteora and automatically 
selects the best DEX for each trade."
```

**Screen**: Point out the `selectedDEX` and `bestPrice` in WebSocket updates

---

### **Scene 6: Database & Order History (15 seconds)**
```
"All orders and events are stored in PostgreSQL for full audit history."
```

**Actions**:
1. Make a GET request to `/api/orders/{orderId}` 
2. Show complete order details and event timeline

**Screen**: Postman showing order details with events array

---

## **🎯 Key Points to Highlight**

✅ **Concurrent Processing**: "10 orders processing simultaneously"  
✅ **DEX Routing**: "Automatically finds best prices"  
✅ **Real-time Updates**: "Live WebSocket status updates"  
✅ **Queue System**: "BullMQ with retry logic"  
✅ **Mock Implementation**: "2-5% price variance, realistic delays"

---

## **📋 Pre-Demo Checklist**

- [ ] Server running on `localhost:3000`
- [ ] Postman collection imported and ready
- [ ] WebSocket testing tool ready (or browser console)
- [ ] Screen recording software setup
- [ ] Audio levels tested
- [ ] Demo script practiced

---

## **🎥 Recording Setup**

**Tools needed**:
- Screen recorder (OBS Studio, Camtasia, or Loom)
- Postman for API calls
- WebSocket testing client (WebSocket King or browser console)
- Code editor showing project structure

**Recording tips**:
- Use 1080p resolution
- Zoom in on important text/code
- Speak clearly and at moderate pace
- Show mouse clicks clearly
- Keep it under 2 minutes

---

## **📤 Upload Checklist**

- [ ] Video exported in MP4 format
- [ ] Thumbnail created
- [ ] Title: "Building a Crypto DEX Aggregator - Real-time Order Execution Engine"
- [ ] Description includes GitHub repo link
- [ ] Tags: crypto, blockchain, DEX, aggregator, TypeScript, WebSocket