# 🚀 Crypto Telegram Monitor Bot

Enterprise-grade Telegram bot for cryptocurrency price monitoring with real-time alerts, CoinMarketCap API integration, and comprehensive command interface.

## ✨ Features

- 📊 **Real-time Price Monitoring**: Monitor cryptocurrency prices every 5 minutes
- 🚨 **Smart Alerts**: Configurable threshold-based price alerts with emoji indicators
- 💬 **Telegram Integration**: Full command interface for managing coins and settings
- 🔍 **CoinMarketCap API**: Access to 5000+ cryptocurrencies with intelligent search
- 💾 **Persistent Storage**: JSON-based configuration and price history storage
- 🎯 **Individual Thresholds**: Set custom alert thresholds for each coin
- 🔄 **Production Ready**: PM2 support, error handling, and graceful shutdown
- 📈 **Price History**: Track price changes and historical data

## 📋 Default Configuration

The bot comes pre-configured with popular cryptocurrencies:
- **Bitcoin (BTC)** - 5% threshold
- **Solana (SOL)** - 5% threshold  
- **XRP (XRP)** - 5% threshold

## 🚀 Quick Start

### Prerequisites

- Node.js 16.0.0 or higher
- npm or yarn package manager
- Telegram Bot Token
- CoinMarketCap API Key
- Telegram Chat ID

### 1. Clone and Install

```bash
git clone <repository-url>
cd crypto-telegram-monitor
npm install
```

### 2. Environment Setup

Copy the environment template and configure your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_chat_id_here
CMC_API_KEY=your_coinmarketcap_api_key_here
```

### 3. Run the Bot

```bash
# Development mode
npm run dev

# Production mode
npm start

# Using PM2 (recommended for production)
npm run pm2:start
```

## 🔑 Setup Guide

### Getting Telegram Bot Token

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` command
3. Choose a name and username for your bot
4. Copy the bot token from BotFather's response
5. Add the token to your `.env` file

### Getting Telegram Chat ID

**Method 1: Using @userinfobot**
1. Search for [@userinfobot](https://t.me/userinfobot) on Telegram
2. Send any message to the bot
3. Copy your Chat ID from the response

**Method 2: Using Telegram Web**
1. Open [web.telegram.org](https://web.telegram.org)
2. Start a chat with your bot
3. Look at the URL: `https://web.telegram.org/k/#XXXXXXXXX`
4. The numbers after `#` are your Chat ID

### Getting CoinMarketCap API Key

1. Visit [CoinMarketCap API](https://coinmarketcap.com/api/)
2. Sign up for a free account
3. Go to API section in your dashboard
4. Copy your API Key
5. Add the key to your `.env` file

**Free Tier Limits:**
- 333 calls per day
- 10,000 calls per month
- Sufficient for monitoring up to 20 coins

## 📱 Telegram Commands

### 🪙 Coin Management
- `/add <coin>` - Add cryptocurrency to monitoring
- `/remove <coin>` - Remove cryptocurrency from monitoring  
- `/list` - List all monitored cryptocurrencies

### 🎯 Threshold Management
- `/threshold <coin> <percentage>` - Set custom threshold for specific coin
- `/setdefault <percentage>` - Set default threshold for new coins

### 📊 Monitoring & Information
- `/prices` - Show current prices of all monitored coins
- `/status` - Display bot status and configuration
- `/start` - Welcome message and basic information
- `/help` - Show all available commands

### ⚙️ Bot Control
- `/stop` - Stop price monitoring
- `/restart` - Restart price monitoring

### 💡 Command Examples

```bash
# Add popular cryptocurrencies
/add ethereum
/add cardano
/add polygon

# Set custom thresholds
/threshold bitcoin 3.5
/threshold ethereum 7.0

# Change default threshold for new coins
/setdefault 10.0

# Remove coins from monitoring
/remove solana

# Check current prices
/prices

# View bot status
/status
```

## 🏗️ File Structure

```
crypto-telegram-monitor/
├── crypto-monitor.js      # Main application
├── package.json          # Dependencies and scripts
├── .env.example          # Environment template
├── .gitignore           # Git ignore rules
├── README.md            # Documentation
├── bot_config.json      # Bot configuration (auto-generated)
├── price_history.json   # Price history (auto-generated)
└── ecosystem.config.js  # PM2 configuration (optional)
```

## ⚙️ Configuration Files

### bot_config.json
Auto-generated configuration file storing:
- Monitored coins and their settings
- Individual threshold configurations
- Bot settings and preferences

### price_history.json
Auto-generated price history file storing:
- Historical price data
- Timestamp information
- 24-hour change percentages

## 🔧 Production Deployment

### Using PM2 (Recommended)

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'crypto-monitor',
    script: 'crypto-monitor.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
}
```

PM2 Commands:
```bash
# Start the bot
npm run pm2:start

# Monitor status
pm2 status

# View logs
npm run pm2:logs

# Restart bot
npm run pm2:restart

# Stop bot
npm run pm2:stop

# Delete from PM2
npm run pm2:delete
```

### Using Docker

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

USER node

CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t crypto-monitor .
docker run -d --name crypto-monitor --env-file .env crypto-monitor
```

### Using systemd (Linux)

Create `/etc/systemd/system/crypto-monitor.service`:

```ini
[Unit]
Description=Crypto Telegram Monitor
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/crypto-telegram-monitor
ExecStart=/usr/bin/node crypto-monitor.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable crypto-monitor
sudo systemctl start crypto-monitor
sudo systemctl status crypto-monitor
```

## 🛡️ Security Best Practices

### Environment Variables
- Never commit `.env` files to version control
- Use strong, unique API keys
- Rotate API keys regularly
- Restrict bot permissions to necessary commands only

### Telegram Security
- Use private chats or secure groups only
- Regularly review bot permissions
- Monitor bot usage logs
- Consider implementing user authentication for sensitive commands

### API Security
- Monitor API usage to prevent quota exhaustion
- Implement rate limiting if needed
- Use HTTPS endpoints only
- Validate all API responses

## 🔍 Monitoring & Logging

### Built-in Monitoring
- Real-time price change detection
- Error logging with timestamps
- Configuration change tracking
- API response monitoring

### Log Analysis
```bash
# View PM2 logs
pm2 logs crypto-monitor

# View specific log types
pm2 logs crypto-monitor --err    # Error logs only
pm2 logs crypto-monitor --out    # Output logs only

# Tail logs in real-time
pm2 logs crypto-monitor --lines 100
```

### Health Checks
The bot includes automatic health monitoring:
- API connectivity checks
- Telegram bot connection monitoring
- Configuration file integrity
- Memory usage tracking

## 🚨 Troubleshooting

### Common Issues

**Bot not responding to commands:**
```bash
# Check bot token validity
curl -X GET "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getMe"

# Verify chat ID
# Send a message to your bot and check:
curl -X GET "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates"
```

**API rate limiting:**
- Free CoinMarketCap API: 333 calls/day
- Reduce check frequency if hitting limits
- Consider upgrading to paid plan for higher limits

**Price alerts not working:**
- Verify threshold configurations with `/list`
- Check if notifications are enabled in settings
- Ensure sufficient price movement has occurred

**Configuration file corruption:**
```bash
# Backup and reset configuration
cp bot_config.json bot_config.json.backup
rm bot_config.json
# Restart bot to regenerate default config
```

### Error Codes

| Error | Description | Solution |
|-------|-------------|----------|
| `TELEGRAM_TOKEN_INVALID` | Invalid bot token | Check token in .env file |
| `CMC_API_FORBIDDEN` | Invalid CoinMarketCap API key | Verify API key and quotas |
| `CHAT_ID_INVALID` | Invalid chat ID | Verify chat ID format |
| `CONFIG_PARSE_ERROR` | Corrupted config file | Delete and regenerate config |

## 📊 Performance Optimization

### Memory Usage
- Monitor with PM2: `pm2 monit`
- Restart if memory exceeds 1GB
- Clear old price history periodically

### API Efficiency
- Batch API calls when possible
- Cache coin metadata
- Implement exponential backoff for failures

### Response Time
- Use webhook mode for faster Telegram responses
- Implement command queuing for heavy operations
- Cache frequently accessed data

## 🔄 Updates & Maintenance

### Regular Maintenance
```bash
# Update dependencies
npm update

# Check for security vulnerabilities
npm audit

# Update Node.js version as needed
nvm install node --latest-npm
```

### Backup Strategy
```bash
# Backup configuration files
cp bot_config.json backups/bot_config_$(date +%Y%m%d).json
cp price_history.json backups/price_history_$(date +%Y%m%d).json

# Backup environment file (remove sensitive data first)
cp .env backups/.env.backup
```

## 📈 Advanced Features

### Custom Webhook Integration
Extend the bot to send alerts to other services:

```javascript
// Add to crypto-monitor.js
async sendWebhook(data) {
    await axios.post('https://your-webhook-url.com', {
        coin: data.coin,
        price: data.price,
        change: data.change,
        timestamp: new Date().toISOString()
    });
}
```

### Multiple Chat Support
Modify to support multiple Telegram chats:

```javascript
// Add multiple chat IDs
const chatIds = process.env.TELEGRAM_CHAT_IDS.split(',');

async broadcastMessage(message) {
    for (const chatId of chatIds) {
        await this.sendMessage(chatId, message);
    }
}
```

### Database Integration
Upgrade from JSON to database storage:

```javascript
// Example with SQLite
const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('crypto_monitor.db');

// Create tables and migrate existing JSON data
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter issues or need help:

1. Check the [Troubleshooting](#-troubleshooting) section
2. Review [Common Issues](#common-issues)
3. Open an issue on GitHub
4. Join our community Discord (if available)

## 🙏 Acknowledgments

- [CoinMarketCap](https://coinmarketcap.com/) for providing cryptocurrency data
- [Telegram Bot API](https://core.telegram.org/bots) for bot platform
- [Node.js Community](https://nodejs.org/) for the runtime environment

---

**⚠️ Disclaimer:** This bot is for educational and informational purposes only. Cryptocurrency investments carry high risk. Always do your own research before making investment decisions.