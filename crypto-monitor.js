require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

class CryptoTelegramMonitor {
    constructor() {
        this.bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });
        this.cmcApiKey = process.env.CMC_API_KEY;
        this.chatId = process.env.TELEGRAM_CHAT_ID;
        this.configFile = 'bot_config.json';
        this.historyFile = 'price_history.json';
        this.monitoringInterval = null;
        this.isMonitoring = false;
        
        this.defaultConfig = {
            coins: {
                'bitcoin': { symbol: 'BTC', threshold: 5.0, enabled: true },
                'solana': { symbol: 'SOL', threshold: 5.0, enabled: true },
                'ripple': { symbol: 'XRP', threshold: 5.0, enabled: true }
            },
            settings: {
                checkInterval: 5,
                defaultThreshold: 5.0,
                enableNotifications: true
            }
        };

        this.priceHistory = {};
        this.coinCache = new Map();
        this.lastCacheUpdate = 0;
        this.cacheExpiry = 3600000;

        this.init();
    }

    async init() {
        try {
            await this.loadConfig();
            await this.loadPriceHistory();
            this.setupCommands();
            this.startMonitoring();
            console.log('🚀 Crypto Monitor Bot started successfully!');
        } catch (error) {
            console.error('❌ Failed to initialize bot:', error);
            process.exit(1);
        }
    }

    async loadConfig() {
        try {
            const data = await fs.readFile(this.configFile, 'utf8');
            this.config = JSON.parse(data);
        } catch (error) {
            console.log('📝 Creating default configuration...');
            this.config = { ...this.defaultConfig };
            await this.saveConfig();
        }
    }

    async saveConfig() {
        try {
            await fs.writeFile(this.configFile, JSON.stringify(this.config, null, 2));
        } catch (error) {
            console.error('❌ Failed to save config:', error);
        }
    }

    async loadPriceHistory() {
        try {
            const data = await fs.readFile(this.historyFile, 'utf8');
            this.priceHistory = JSON.parse(data);
        } catch (error) {
            console.log('📊 Creating new price history...');
            this.priceHistory = {};
            await this.savePriceHistory();
        }
    }

    async savePriceHistory() {
        try {
            await fs.writeFile(this.historyFile, JSON.stringify(this.priceHistory, null, 2));
        } catch (error) {
            console.error('❌ Failed to save price history:', error);
        }
    }

    setupCommands() {
        this.bot.onText(/\/start/, (msg) => this.handleStart(msg));
        this.bot.onText(/\/help/, (msg) => this.handleHelp(msg));
        this.bot.onText(/\/add (.+)/, (msg, match) => this.handleAdd(msg, match[1]));
        this.bot.onText(/\/remove (.+)/, (msg, match) => this.handleRemove(msg, match[1]));
        this.bot.onText(/\/threshold (.+) (.+)/, (msg, match) => this.handleThreshold(msg, match[1], match[2]));
        this.bot.onText(/\/setdefault (.+)/, (msg, match) => this.handleSetDefault(msg, match[1]));
        this.bot.onText(/\/list/, (msg) => this.handleList(msg));
        this.bot.onText(/\/status/, (msg) => this.handleStatus(msg));
        this.bot.onText(/\/prices/, (msg) => this.handlePrices(msg));
        this.bot.onText(/\/stop/, (msg) => this.handleStop(msg));
        this.bot.onText(/\/restart/, (msg) => this.handleRestart(msg));

        this.bot.on('polling_error', (error) => {
            console.error('❌ Polling error:', error);
        });

        process.on('SIGINT', () => this.gracefulShutdown());
        process.on('SIGTERM', () => this.gracefulShutdown());
    }

    async handleStart(msg) {
        const welcomeMessage = `
🚀 *Crypto Price Monitor Bot*

Welcome! I'm here to help you monitor cryptocurrency prices and send alerts when significant price changes occur.

*Default monitored coins:*
• Bitcoin (BTC) - 5% threshold
• Solana (SOL) - 5% threshold  
• XRP (XRP) - 5% threshold

*Available commands:*
/help - Show all commands
/list - List monitored coins
/prices - Show current prices
/status - Show bot status

Type /help for detailed command information.
        `;
        
        await this.sendMessage(msg.chat.id, welcomeMessage);
    }

    async handleHelp(msg) {
        const helpMessage = `
📖 *Crypto Monitor Commands*

*Coin Management:*
/add <coin> - Add coin to monitoring (e.g., /add ethereum)
/remove <coin> - Remove coin from monitoring
/list - List all monitored coins

*Threshold Management:*
/threshold <coin> <percentage> - Set threshold for specific coin
/setdefault <percentage> - Set default threshold for new coins

*Monitoring:*
/prices - Show current prices of all monitored coins
/status - Show bot monitoring status
/stop - Stop price monitoring
/restart - Restart price monitoring

*Examples:*
• /add cardano
• /threshold bitcoin 3.5
• /setdefault 7.0
• /remove solana

*Note:* Coin names should be in lowercase (bitcoin, ethereum, solana, etc.)
        `;
        
        await this.sendMessage(msg.chat.id, helpMessage);
    }

    async handleAdd(msg, coinName) {
        try {
            const coin = await this.searchCoin(coinName.toLowerCase());
            if (!coin) {
                return await this.sendMessage(msg.chat.id, `❌ Coin "${coinName}" not found. Please check the spelling.`);
            }

            this.config.coins[coin.id] = {
                symbol: coin.symbol,
                threshold: this.config.settings.defaultThreshold,
                enabled: true
            };

            await this.saveConfig();
            await this.sendMessage(msg.chat.id, `✅ Added ${coin.name} (${coin.symbol}) with ${this.config.settings.defaultThreshold}% threshold`);
        } catch (error) {
            console.error('Error adding coin:', error);
            await this.sendMessage(msg.chat.id, '❌ Failed to add coin. Please try again.');
        }
    }

    async handleRemove(msg, coinName) {
        const coinId = coinName.toLowerCase();
        if (this.config.coins[coinId]) {
            const symbol = this.config.coins[coinId].symbol;
            delete this.config.coins[coinId];
            delete this.priceHistory[coinId];
            
            await this.saveConfig();
            await this.savePriceHistory();
            await this.sendMessage(msg.chat.id, `✅ Removed ${coinName.toUpperCase()} (${symbol}) from monitoring`);
        } else {
            await this.sendMessage(msg.chat.id, `❌ Coin "${coinName}" is not being monitored`);
        }
    }

    async handleThreshold(msg, coinName, threshold) {
        const coinId = coinName.toLowerCase();
        const thresholdValue = parseFloat(threshold);
        
        if (isNaN(thresholdValue) || thresholdValue <= 0) {
            return await this.sendMessage(msg.chat.id, '❌ Invalid threshold. Please enter a positive number.');
        }

        if (this.config.coins[coinId]) {
            this.config.coins[coinId].threshold = thresholdValue;
            await this.saveConfig();
            await this.sendMessage(msg.chat.id, `✅ Set threshold for ${coinName.toUpperCase()} to ${thresholdValue}%`);
        } else {
            await this.sendMessage(msg.chat.id, `❌ Coin "${coinName}" is not being monitored. Add it first with /add ${coinName}`);
        }
    }

    async handleSetDefault(msg, threshold) {
        const thresholdValue = parseFloat(threshold);
        
        if (isNaN(thresholdValue) || thresholdValue <= 0) {
            return await this.sendMessage(msg.chat.id, '❌ Invalid threshold. Please enter a positive number.');
        }

        this.config.settings.defaultThreshold = thresholdValue;
        await this.saveConfig();
        await this.sendMessage(msg.chat.id, `✅ Set default threshold to ${thresholdValue}% for new coins`);
    }

    async handleList(msg) {
        const coins = Object.entries(this.config.coins);
        if (coins.length === 0) {
            return await this.sendMessage(msg.chat.id, '📝 No coins are currently being monitored.');
        }

        let message = '📊 *Monitored Coins:*\n\n';
        for (const [coinId, coinData] of coins) {
            const status = coinData.enabled ? '✅' : '❌';
            message += `${status} ${coinData.symbol} (${coinId}) - ${coinData.threshold}% threshold\n`;
        }
        
        await this.sendMessage(msg.chat.id, message);
    }

    async handleStatus(msg) {
        const coinCount = Object.keys(this.config.coins).length;
        const enabledCount = Object.values(this.config.coins).filter(coin => coin.enabled).length;
        
        const statusMessage = `
📈 *Bot Status*

🔄 Monitoring: ${this.isMonitoring ? 'Active' : 'Stopped'}
📊 Total coins: ${coinCount}
✅ Active coins: ${enabledCount}
⏱️ Check interval: ${this.config.settings.checkInterval} minutes
🎯 Default threshold: ${this.config.settings.defaultThreshold}%
🔔 Notifications: ${this.config.settings.enableNotifications ? 'Enabled' : 'Disabled'}

Last price update: ${this.lastPriceUpdate || 'Never'}
        `;
        
        await this.sendMessage(msg.chat.id, statusMessage);
    }

    async handlePrices(msg) {
        try {
            const coinIds = Object.keys(this.config.coins);
            if (coinIds.length === 0) {
                return await this.sendMessage(msg.chat.id, '📝 No coins are currently being monitored.');
            }

            const prices = await this.getCryptoPrices(coinIds);
            let message = '💰 *Current Prices:*\n\n';
            
            for (const [coinId, priceData] of Object.entries(prices)) {
                const coinConfig = this.config.coins[coinId];
                const price = priceData.quote.USD.price;
                const change24h = priceData.quote.USD.percent_change_24h;
                const changeIcon = change24h >= 0 ? '📈' : '📉';
                
                message += `${changeIcon} *${coinConfig.symbol}*: $${this.formatPrice(price)}\n`;
                message += `   24h: ${change24h >= 0 ? '+' : ''}${change24h.toFixed(2)}%\n\n`;
            }
            
            await this.sendMessage(msg.chat.id, message);
        } catch (error) {
            console.error('Error fetching prices:', error);
            await this.sendMessage(msg.chat.id, '❌ Failed to fetch current prices. Please try again.');
        }
    }

    async handleStop(msg) {
        this.stopMonitoring();
        await this.sendMessage(msg.chat.id, '🛑 Price monitoring stopped');
    }

    async handleRestart(msg) {
        this.stopMonitoring();
        this.startMonitoring();
        await this.sendMessage(msg.chat.id, '🔄 Price monitoring restarted');
    }

    async searchCoin(query) {
        try {
            if (Date.now() - this.lastCacheUpdate > this.cacheExpiry) {
                await this.updateCoinCache();
            }

            const exactMatch = Array.from(this.coinCache.values()).find(
                coin => coin.id === query || coin.symbol.toLowerCase() === query
            );
            
            if (exactMatch) return exactMatch;

            const partialMatch = Array.from(this.coinCache.values()).find(
                coin => coin.name.toLowerCase().includes(query) || coin.id.includes(query)
            );
            
            return partialMatch || null;
        } catch (error) {
            console.error('Error searching coin:', error);
            return null;
        }
    }

    async updateCoinCache() {
        try {
            const response = await axios.get('https://pro-api.coinmarketcap.com/v1/cryptocurrency/map', {
                headers: { 'X-CMC_PRO_API_KEY': this.cmcApiKey },
                params: { limit: 5000, sort: 'cmc_rank' }
            });

            this.coinCache.clear();
            response.data.data.forEach(coin => {
                this.coinCache.set(coin.id, coin);
            });
            
            this.lastCacheUpdate = Date.now();
            console.log(`📡 Updated coin cache with ${this.coinCache.size} coins`);
        } catch (error) {
            console.error('Failed to update coin cache:', error);
        }
    }

    async getCryptoPrices(coinIds) {
        try {
            const response = await axios.get('https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest', {
                headers: { 'X-CMC_PRO_API_KEY': this.cmcApiKey },
                params: { slug: coinIds.join(',') }
            });
            
            return response.data.data;
        } catch (error) {
            console.error('Error fetching crypto prices:', error);
            throw error;
        }
    }

    async checkPriceChanges() {
        try {
            const coinIds = Object.keys(this.config.coins).filter(id => this.config.coins[id].enabled);
            if (coinIds.length === 0) return;

            const prices = await this.getCryptoPrices(coinIds);
            
            for (const [coinId, priceData] of Object.entries(prices)) {
                const currentPrice = priceData.quote.USD.price;
                const coinConfig = this.config.coins[coinId];
                
                if (this.priceHistory[coinId]) {
                    const lastPrice = this.priceHistory[coinId].price;
                    const percentChange = ((currentPrice - lastPrice) / lastPrice) * 100;
                    
                    if (Math.abs(percentChange) >= coinConfig.threshold) {
                        await this.sendPriceAlert(coinId, coinConfig, currentPrice, lastPrice, percentChange);
                    }
                }
                
                this.priceHistory[coinId] = {
                    price: currentPrice,
                    timestamp: Date.now(),
                    change24h: priceData.quote.USD.percent_change_24h
                };
            }
            
            await this.savePriceHistory();
            this.lastPriceUpdate = new Date().toLocaleString();
            
        } catch (error) {
            console.error('Error checking price changes:', error);
        }
    }

    async sendPriceAlert(coinId, coinConfig, currentPrice, lastPrice, percentChange) {
        if (!this.config.settings.enableNotifications) return;

        const isIncrease = percentChange > 0;
        const emoji = isIncrease ? '🚀' : '📉';
        const direction = isIncrease ? 'increased' : 'decreased';
        
        const alertMessage = `
${emoji} *PRICE ALERT* ${emoji}

💰 *${coinConfig.symbol}* has ${direction} by *${Math.abs(percentChange).toFixed(2)}%*

📊 Previous: $${this.formatPrice(lastPrice)}
📊 Current: $${this.formatPrice(currentPrice)}
🎯 Threshold: ${coinConfig.threshold}%

🕐 ${new Date().toLocaleString()}
        `;
        
        if (this.chatId) {
            await this.sendMessage(this.chatId, alertMessage);
        }
    }

    formatPrice(price) {
        if (price >= 1) {
            return price.toLocaleString('en-US', { 
                minimumFractionDigits: 2, 
                maximumFractionDigits: 2 
            });
        } else {
            return price.toFixed(6);
        }
    }

    async sendMessage(chatId, message) {
        try {
            await this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
        } catch (error) {
            console.error('Error sending message:', error);
        }
    }

    startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        const intervalMs = this.config.settings.checkInterval * 60 * 1000;
        
        this.monitoringInterval = setInterval(() => {
            this.checkPriceChanges();
        }, intervalMs);
        
        this.checkPriceChanges();
        console.log(`📊 Started price monitoring (checking every ${this.config.settings.checkInterval} minutes)`);
    }

    stopMonitoring() {
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        this.isMonitoring = false;
        console.log('🛑 Stopped price monitoring');
    }

    async gracefulShutdown() {
        console.log('🔄 Shutting down gracefully...');
        this.stopMonitoring();
        await this.saveConfig();
        await this.savePriceHistory();
        process.exit(0);
    }
}

if (require.main === module) {
    const monitor = new CryptoTelegramMonitor();
}

module.exports = CryptoTelegramMonitor;