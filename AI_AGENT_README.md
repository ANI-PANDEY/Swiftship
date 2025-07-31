# SwiftShip AI Agent - Customer Assistance System

## 🤖 Overview

The SwiftShip AI Agent is an intelligent customer service assistant integrated into your SwiftShip Couriers application. It provides 24/7 automated support for customers with capabilities including order tracking, pricing quotes, booking assistance, and general inquiries.

## ✨ Features

### Core Capabilities
- **🔍 Order Tracking**: Real-time order status updates and delivery tracking
- **💰 Pricing Quotes**: Instant pricing calculations based on package details
- **📦 Booking Assistance**: Step-by-step guidance for new delivery bookings
- **🤝 Customer Support**: Intelligent handling of complaints and support requests
- **📱 Multi-platform**: Works on web, mobile, and can be extended to WhatsApp/SMS

### Advanced Features
- **Context Awareness**: Remembers conversation history for better responses
- **Intent Recognition**: Automatically detects what customers want to do
- **Smart Routing**: Escalates complex issues to human agents when needed
- **Real-time Integration**: Connects directly to your order and user databases
- **Multilingual Support**: Can be extended to support multiple languages

## 🏗️ Architecture

### Frontend Components
```
components/
├── ai-chat.tsx              # Main chat interface
├── ai-chat-toggle.tsx       # Chat toggle button
└── hooks/use-ai-chat.tsx    # Chat state management
```

### Backend Services
```
services/
├── aiAgentService.js        # Core AI logic and OpenAI integration
routes/
├── ai-agent.js             # API endpoints for chat functionality
```

### API Endpoints
```
POST /api/ai-agent/chat           # Send message to AI
GET  /api/ai-agent/conversations  # Get chat history (authenticated)
POST /api/ai-agent/quick-action   # Execute quick actions
```

## 🚀 Getting Started

### Prerequisites
1. OpenAI API key
2. Node.js and npm installed
3. MongoDB database
4. All SwiftShip dependencies installed

### Installation

1. **Install AI Dependencies** (already done):
   ```bash
   npm install openai @ai-sdk/openai ai --legacy-peer-deps
   ```

2. **Set Environment Variables**:
   Create a `.env` file with:
   ```env
   OPENAI_API_KEY=your-openai-api-key-here
   MONGODB_URI=mongodb://localhost:27017/swiftship
   JWT_SECRET=your-jwt-secret
   ```

3. **Start the Application**:
   ```bash
   npm run dev
   ```

4. **Access the AI Agent**:
   - Visit `http://localhost:3000`
   - Click the AI Assistant button in navigation
   - Or use the floating chat button
   - Demo page: `http://localhost:3000/ai-demo`

## 💬 Usage Examples

### Customer Interactions

**Order Tracking:**
```
Customer: "Track my order SW123ABC456"
AI: "🔍 Tracking Order SW123ABC456
     Status: In Transit 🚛
     Estimated Delivery: Tomorrow by 6 PM
     Current Location: Distribution Center, Mumbai"
```

**Pricing Inquiry:**
```
Customer: "What's the price to send a 2kg package from Delhi to Mumbai?"
AI: "💰 Pricing Estimate
     Package: 2kg general item
     Route: Delhi → Mumbai
     Service: STANDARD
     Total: ₹165"
```

**Booking Assistance:**
```
Customer: "I want to book a delivery"
AI: "📋 I'll help you book a delivery! Here's what I need:
     • Sender information
     • Recipient details
     • Package specifications
     • Delivery preferences"
```

### API Usage

**Send Message:**
```javascript
const response = await fetch('/api/ai-agent/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: "Track my order SW123ABC456",
    conversationId: "conv_123",
    context: {}
  })
});
```

**Quick Action:**
```javascript
const response = await fetch('/api/ai-agent/quick-action', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: "track_order",
    data: { orderId: "SW123ABC456" }
  })
});
```

## 🔧 Configuration

### AI Agent Settings
The AI agent can be configured in `services/aiAgentService.js`:

```javascript
// Customize the system prompt
this.systemPrompt = `You are SwiftShip AI, an intelligent customer service assistant...`;

// Adjust response parameters
const completion = await this.openai.chat.completions.create({
  model: "gpt-3.5-turbo",  // or "gpt-4" for better responses
  temperature: 0.7,        // Creativity level (0-1)
  max_tokens: 500         // Response length limit
});
```

### Intent Recognition
Add new intents in the `analyzeIntent` method:

```javascript
// Add custom intent detection
case 'custom_intent':
  return await this.handleCustomIntent(message, intent.details);
```

## 🎨 Customization

### UI Customization
Modify the chat interface in `components/ai-chat.tsx`:
- Change colors and styling
- Add custom message types
- Modify suggested actions
- Customize animations

### Response Templates
Add new response templates in `aiAgentService.js`:
- Create new handler methods
- Add custom message formatting
- Include rich media responses

### Integration Points
- **Order System**: Direct integration with Order model
- **User System**: Access to user profiles and history
- **Pricing Service**: Real-time pricing calculations
- **Notification System**: Send follow-up notifications

## 📊 Analytics & Monitoring

### Conversation Logging
All conversations are logged for:
- Performance monitoring
- Training data collection
- Customer satisfaction analysis
- Issue identification

### Metrics Tracking
Monitor key metrics:
- Response time
- Resolution rate
- Customer satisfaction
- Escalation frequency

## 🔒 Security & Privacy

### Data Protection
- No sensitive data stored in conversation logs
- User authentication for personalized features
- Rate limiting on API endpoints
- Input validation and sanitization

### API Security
- JWT token authentication for user-specific features
- CORS configuration for frontend access
- Request validation and error handling

## 🚀 Deployment

### Production Setup
1. Set production environment variables
2. Configure OpenAI API limits
3. Set up monitoring and logging
4. Configure rate limiting
5. Enable HTTPS

### Scaling Considerations
- Implement conversation history database
- Add Redis for session management
- Set up load balancing for high traffic
- Consider OpenAI API rate limits

## 🛠️ Troubleshooting

### Common Issues

**AI Not Responding:**
- Check OpenAI API key in environment variables
- Verify API quota and billing
- Check network connectivity

**Chat Interface Not Loading:**
- Ensure all dependencies are installed
- Check browser console for errors
- Verify Next.js is running properly

**Order Tracking Not Working:**
- Verify MongoDB connection
- Check Order model integration
- Ensure proper authentication

### Debug Mode
Enable debug logging by setting:
```env
NODE_ENV=development
```

## 🔄 Future Enhancements

### Planned Features
- **Voice Integration**: Voice-to-text and text-to-voice
- **WhatsApp Integration**: Direct WhatsApp bot
- **Multilingual Support**: Support for Hindi and other languages
- **Advanced Analytics**: Detailed conversation analytics
- **Custom Training**: Fine-tuned models for better responses

### Integration Opportunities
- **CRM Integration**: Connect with customer management systems
- **Payment Processing**: Handle payment-related queries
- **Inventory Management**: Real-time inventory updates
- **Third-party APIs**: Weather, traffic, and location services

## 📞 Support

For technical support or questions about the AI Agent:
- Check the troubleshooting section above
- Review the code comments in the service files
- Test with the demo page at `/ai-demo`
- Monitor the console logs for error messages

## 📄 License

This AI Agent is part of the SwiftShip Couriers application and follows the same licensing terms.

---

**Built with ❤️ for SwiftShip Couriers**

*Providing intelligent, 24/7 customer assistance to enhance your delivery experience.*