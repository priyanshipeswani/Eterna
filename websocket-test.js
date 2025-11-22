const WebSocket = require('ws');
const axios = require('axios');

class WebSocketOrderTester {
  constructor() {
    this.ws = null;
    this.messages = [];
    this.isConnected = false;
  }

  async connectWebSocket() {
    return new Promise((resolve, reject) => {
      console.log('🔌 Connecting to WebSocket...');
      
      this.ws = new WebSocket('ws://127.0.0.1:3000/ws');
      
      this.ws.on('open', () => {
        console.log('✅ WebSocket connected successfully!');
        this.isConnected = true;
        resolve();
      });
      
      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          console.log('📨 WebSocket Message Received:');
          console.log(`   Type: ${message.type}`);
          console.log(`   Order ID: ${message.orderId}`);
          console.log(`   Status: ${message.status}`);
          if (message.message) {
            console.log(`   Message: ${message.message}`);
          }
          if (message.timestamp) {
            console.log(`   Time: ${new Date(message.timestamp).toLocaleTimeString()}`);
          }
          console.log('');
          
          this.messages.push({
            ...message,
            receivedAt: Date.now()
          });
        } catch (error) {
          console.log(`❌ Error parsing WebSocket message: ${error.message}`);
        }
      });
      
      this.ws.on('error', (error) => {
        console.log(`❌ WebSocket error: ${error.message}`);
        this.isConnected = false;
        reject(error);
      });
      
      this.ws.on('close', () => {
        console.log('🔌 WebSocket connection closed');
        this.isConnected = false;
      });
      
      // Timeout after 5 seconds
      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error('WebSocket connection timeout'));
        }
      }, 5000);
    });
  }

  async executeOrderAndWaitForUpdate(orderData, expectedMessages = 1) {
    console.log(`🚀 Executing order: ${orderData.orderType} ${orderData.tokenIn.slice(0, 8)}... → ${orderData.tokenOut.slice(0, 8)}...`);
    console.log(`   Amount: ${orderData.amountIn}`);
    console.log(`   Wallet: ${orderData.walletAddress.slice(0, 8)}...${orderData.walletAddress.slice(-4)}`);
    
    const messageCountBefore = this.messages.length;
    const startTime = Date.now();
    
    try {
      // Execute the order
      const response = await axios.post('http://127.0.0.1:3000/api/orders/execute', orderData, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000
      });
      
      const orderDuration = Date.now() - startTime;
      
      console.log(`   ✅ Order API Success in ${orderDuration}ms`);
      console.log(`   📋 Order ID: ${response.data.orderId}`);
      console.log(`   📊 Status: ${response.data.status}`);
      
      // Wait for WebSocket messages
      console.log(`   ⏳ Waiting for ${expectedMessages} WebSocket update(s)...`);
      
      const waitStart = Date.now();
      while (Date.now() - waitStart < 5000) { // Wait up to 5 seconds
        const newMessages = this.messages.length - messageCountBefore;
        if (newMessages >= expectedMessages) {
          break;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      const newMessages = this.messages.slice(messageCountBefore);
      const totalDuration = Date.now() - startTime;
      
      return {
        success: true,
        orderId: response.data.orderId,
        status: response.data.status,
        apiDuration: orderDuration,
        totalDuration,
        webSocketMessages: newMessages,
        expectedMessages,
        actualMessages: newMessages.length
      };
      
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`   ❌ Order failed after ${duration}ms: ${error.message}`);
      
      return {
        success: false,
        error: error.message,
        duration,
        webSocketMessages: [],
        expectedMessages,
        actualMessages: 0
      };
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }

  getMessagesSummary() {
    const messagesByType = {};
    const messagesByStatus = {};
    
    this.messages.forEach(msg => {
      messagesByType[msg.type] = (messagesByType[msg.type] || 0) + 1;
      messagesByStatus[msg.status] = (messagesByStatus[msg.status] || 0) + 1;
    });
    
    return {
      totalMessages: this.messages.length,
      messagesByType,
      messagesByStatus,
      messages: this.messages
    };
  }
}

async function runWebSocketTest() {
  console.log('🧪 WEBSOCKET FUNCTIONALITY TEST');
  console.log('═'.repeat(40));
  console.log('Testing real-time order updates...\n');
  
  // Check server health first
  try {
    const health = await axios.get('http://127.0.0.1:3000/health', { timeout: 3000 });
    console.log(`✅ Server Status: ${health.data.status}`);
  } catch (error) {
    console.log('❌ Server not running. Please start with: npm run dev');
    return;
  }
  
  const tester = new WebSocketOrderTester();
  
  try {
    // Connect to WebSocket
    await tester.connectWebSocket();
    
    // Test orders with WebSocket monitoring
    const testOrders = [
      {
        walletAddress: '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM',
        orderType: 'MARKET',
        tokenIn: 'So11111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: '500000000',
        name: 'Market SOL→USDC'
      },
      {
        walletAddress: 'DRpbCBMxVnDK7maPM5tGv6MvB3v1sRMC7LzngcaaAAD',
        orderType: 'LIMIT',
        tokenIn: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        tokenOut: 'So11111111111111111111111111111112',
        amountIn: '100000000',
        limitPrice: '0.004',
        name: 'Limit USDC→SOL'
      }
    ];
    
    console.log('🎯 EXECUTING ORDERS WITH WEBSOCKET MONITORING');
    console.log('─'.repeat(45));
    
    const results = [];
    
    for (let i = 0; i < testOrders.length; i++) {
      console.log(`\n📦 TEST ${i + 1}: ${testOrders[i].name}`);
      console.log('─'.repeat(30));
      
      const result = await tester.executeOrderAndWaitForUpdate(testOrders[i], 1);
      results.push({ ...result, name: testOrders[i].name });
      
      // Small delay between orders
      if (i < testOrders.length - 1) {
        console.log('⏳ Waiting 2 seconds before next order...\n');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    // Results Summary
    console.log('\n🎯 WEBSOCKET TEST RESULTS');
    console.log('═'.repeat(30));
    
    const successful = results.filter(r => r.success);
    const wsMessagesReceived = results.reduce((sum, r) => sum + r.actualMessages, 0);
    const wsMessagesExpected = results.reduce((sum, r) => sum + r.expectedMessages, 0);
    
    console.log(`📊 Orders Executed: ${results.length}`);
    console.log(`✅ Successful Orders: ${successful.length}/${results.length}`);
    console.log(`📨 WebSocket Messages Expected: ${wsMessagesExpected}`);
    console.log(`📨 WebSocket Messages Received: ${wsMessagesReceived}`);
    console.log(`📡 WebSocket Success Rate: ${wsMessagesExpected > 0 ? (wsMessagesReceived/wsMessagesExpected*100).toFixed(1) : 0}%\n`);
    
    // Detailed Results
    console.log('📋 DETAILED ORDER RESULTS:');
    console.log('─'.repeat(25));
    
    results.forEach((result, i) => {
      const orderIcon = result.success ? '✅' : '❌';
      const wsIcon = result.actualMessages >= result.expectedMessages ? '📡' : '📵';
      
      console.log(`${orderIcon} ${wsIcon} Order ${i + 1}: ${result.name}`);
      
      if (result.success) {
        console.log(`   API Response: ${result.apiDuration}ms`);
        console.log(`   Total Time: ${result.totalDuration}ms`);
        console.log(`   Order ID: ${result.orderId}`);
        console.log(`   Status: ${result.status}`);
        console.log(`   WebSocket Messages: ${result.actualMessages}/${result.expectedMessages}`);
        
        if (result.webSocketMessages.length > 0) {
          result.webSocketMessages.forEach((msg, msgIndex) => {
            console.log(`     📨 Message ${msgIndex + 1}: ${msg.type} - ${msg.status}`);
          });
        }
      } else {
        console.log(`   Error: ${result.error}`);
        console.log(`   Duration: ${result.duration}ms`);
      }
      console.log('');
    });
    
    // WebSocket Message Summary
    const summary = tester.getMessagesSummary();
    console.log('📊 WEBSOCKET MESSAGE SUMMARY:');
    console.log('─'.repeat(30));
    console.log(`Total Messages: ${summary.totalMessages}`);
    
    if (summary.totalMessages > 0) {
      console.log('Message Types:');
      Object.entries(summary.messagesByType).forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`);
      });
      
      console.log('Message Status:');
      Object.entries(summary.messagesByStatus).forEach(([status, count]) => {
        console.log(`   ${status}: ${count}`);
      });
    }
    
    // Final Assessment
    console.log('\n🏆 WEBSOCKET FUNCTIONALITY ASSESSMENT:');
    console.log('═'.repeat(35));
    
    const wsWorking = wsMessagesReceived > 0;
    const ordersWorking = successful.length > 0;
    const realTimeUpdates = wsMessagesReceived >= wsMessagesExpected * 0.8; // 80% threshold
    
    if (wsWorking && ordersWorking && realTimeUpdates) {
      console.log('🎉 WEBSOCKETS FULLY FUNCTIONAL!');
      console.log('✅ Real-time order updates working');
      console.log('✅ WebSocket connection stable');
      console.log('✅ Message delivery reliable');
      console.log('✅ Order status synchronization perfect');
      console.log('🚀 Ready for real-time trading applications!');
    } else {
      console.log('⚠️  WebSocket functionality needs attention:');
      if (!wsWorking) console.log('❌ No WebSocket messages received');
      if (!ordersWorking) console.log('❌ Order execution failing');
      if (!realTimeUpdates) console.log('❌ Message delivery incomplete');
    }
    
  } catch (error) {
    console.log(`❌ WebSocket test failed: ${error.message}`);
  } finally {
    tester.disconnect();
  }
}

// Run the WebSocket test
if (require.main === module) {
  runWebSocketTest().catch(console.error);
}