# 💳 Pesapal & Bybit Integration Guide

## Overview

Your Trading AI Platform now supports:

✅ **Pesapal** - Card/Mobile Money payments (African markets)
- Credit/Debit Cards (Visa, Mastercard, AMEX)
- Mobile Money (M-Pesa, Airtel Money, Tigo Pesa, etc.)
- Available in: Kenya, Uganda, Tanzania, Rwanda, South Africa, etc.

✅ **Bybit** - Cryptocurrency payments
- Bitcoin (BTC)
- Ethereum (ETH)
- Global availability
- Testnet for development

---

## Part 1: Pesapal Integration

### Step 1: Create Pesapal Account

1. Go to: https://www.pesapal.com/
2. Click "Sign Up" → "Business Account"
3. Fill in your business details
4. Verify your email
5. Set up 2FA for security

### Step 2: Get Pesapal API Credentials

1. Login to Pesapal Dashboard
2. Go to: **Settings** → **API Credentials**
3. Copy the following:
   - **API Key**
   - **API Secret**
   - **Consumer Key** (OAuth)
   - **Consumer Secret** (OAuth)

### Step 3: Update Configuration

Edit your `.env` file:

```bash
# Pesapal Credentials
PESAPAL_API_KEY=your_api_key_here
PESAPAL_API_SECRET=your_api_secret_here
PESAPAL_CONSUMER_KEY=your_consumer_key_here
PESAPAL_CONSUMER_SECRET=your_consumer_secret_here

# Set to sandbox for testing
PESAPAL_MODE=sandbox

# Your callback URL (where user returns after payment)
PESAPAL_CALLBACK_URL=https://yourdomain.com/api/payment/pesapal/callback
```

### Step 4: Setup Webhook/Callback

In Pesapal Dashboard:
1. Settings → Webhooks
2. Add webhook endpoint: `https://yourdomain.com/api/payment/pesapal/callback`
3. Select events: "Payment Completed", "Payment Failed"
4. Save

### Step 5: Test in Development

```bash
# For local testing, use ngrok
ngrok http 5000

# Get URL like: https://xxxxx.ngrok.io
# Use this in Pesapal callback settings during testing
```

---

## Part 2: Bybit Integration

### Step 1: Create Bybit Account

1. Go to: https://www.bybit.com/
2. Sign up for an account
3. Complete identity verification (KYC)
4. Enable 2FA

### Step 2: Get Bybit API Credentials

1. Login to Bybit
2. Go to: **Account** → **API Management**
3. Create new API key with permissions:
   - ✅ Wallet (Read)
   - ✅ Order (Read/Write)
4. Copy:
   - **API Key**
   - **API Secret**

### Step 3: Update Configuration

Edit your `.env` file:

```bash
# Bybit Credentials
BYBIT_API_KEY=your_api_key_here
BYBIT_API_SECRET=your_api_secret_here

# Use testnet for development (set to false for production)
BYBIT_TESTNET=true

# Success/Cancel URLs
BYBIT_SUCCESS_URL=https://yourdomain.com/success
BYBIT_CANCEL_URL=https://yourdomain.com/payment?canceled=true
```

### Step 4: Test in Development

```bash
# With BYBIT_TESTNET=true, you get:
# - Testnet API endpoint
# - Test crypto (no real money)
# - All features available for testing
```

### Step 5: Deploy for Production

When ready to go live:

```bash
# In .env file
BYBIT_TESTNET=false

# Use real API keys (not testnet)
# Real crypto transactions will process
```

---

## API Endpoints

### Pesapal Endpoints

```
POST   /api/payment/pesapal/initiate          # Start payment
GET    /api/payment/pesapal/status/<id>       # Check status
POST   /api/payment/pesapal/callback          # Webhook callback
```

### Bybit Endpoints

```
POST   /api/crypto/bybit/create-payment       # Start payment
GET    /api/crypto/bybit/status/<id>          # Check status
```

---

## Usage Examples

### Backend: Initiate Pesapal Payment

```python
from integrated_backend_pesapal_bybit import pesapal

# Create payment
result = pesapal.post_order(
    amount=100,
    currency='USD',
    description='Trading AI Starter Plan',
    reference_id='order_123',
    email='user@example.com',
    phone_number='+254712345678'
)

# Returns:
# {
#   'success': True,
#   'order_tracking_id': 'pesapal_order_id',
#   'redirect_url': 'https://link.pesapal.com/...',
#   'merchant_reference': 'order_123'
# }
```

### Backend: Check Pesapal Status

```python
# Check payment status
status = pesapal.check_order_status('pesapal_order_id')

# Returns:
# {
#   'success': True,
#   'order_tracking_id': 'pesapal_order_id',
#   'status': 'COMPLETED',  # or PENDING, FAILED, CANCELLED
#   'amount': '100',
#   'currency': 'USD'
# }
```

### Backend: Initiate Bybit Payment

```python
from integrated_backend_pesapal_bybit import bybit

# Create payment
result = bybit.create_payment(
    amount_usd=100,
    user_email='user@example.com',
    plan_name='Starter',
    user_id=1
)

# Returns:
# {
#   'success': True,
#   'order_id': 'bybit_order_id',
#   'checkout_url': 'https://checkout.bybit.com/...',
#   'status': 'PENDING'
# }
```

### Backend: Check Bybit Status

```python
# Check payment status
status = bybit.check_payment_status('bybit_order_id')

# Returns:
# {
#   'success': True,
#   'order_id': 'bybit_order_id',
#   'status': 'SUCCESS',  # or PENDING, FAILED
#   'amount': '100',
#   'coin': 'BTC'
# }
```

### Frontend: API Calls

```javascript
// Initiate Pesapal payment
const initiatePayment = async (plan) => {
  const response = await fetch('/api/payment/pesapal/initiate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ plan })
  });
  
  const data = await response.json();
  
  if (data.success) {
    // Redirect to Pesapal
    window.location.href = data.redirect_url;
  }
};

// Check Pesapal status
const checkStatus = async (paymentId) => {
  const response = await fetch(`/api/payment/pesapal/status/${paymentId}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const data = await response.json();
  console.log(data.status); // COMPLETED, PENDING, FAILED
};

// Initiate Bybit crypto payment
const initiateCrypto = async (plan) => {
  const response = await fetch('/api/crypto/bybit/create-payment', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ plan })
  });
  
  const data = await response.json();
  
  if (data.success) {
    // Open Bybit checkout
    window.open(data.checkout_url, '_blank');
    
    // Poll for status
    const interval = setInterval(async () => {
      const statusRes = await fetch(
        `/api/crypto/bybit/status/${data.payment_id}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const statusData = await statusRes.json();
      
      if (statusData.status === 'SUCCESS') {
        clearInterval(interval);
        // Payment complete
      }
    }, 5000);
  }
};
```

---

## Payment Flow

### Pesapal Flow

```
User selects plan
    ↓
Clicks "Pay with Pesapal"
    ↓
API initiates payment
    ↓
User redirected to Pesapal
    ↓
User selects payment method:
    ├─ Card (Visa/Mastercard/AMEX)
    └─ Mobile Money (M-Pesa, Airtel, etc.)
    ↓
User enters payment details
    ↓
Payment processed
    ↓
User redirected back to app
    ↓
Backend checks status
    ↓
If successful: Subscription activated
    ↓
Account unlocked
```

### Bybit Crypto Flow

```
User selects plan
    ↓
Clicks "Pay with Crypto"
    ↓
Selects crypto (Bitcoin or Ethereum)
    ↓
API initiates checkout
    ↓
Bybit checkout page opens
    ↓
User sees wallet address and QR code
    ↓
User sends crypto from wallet
    ↓
Blockchain confirms
    ↓
Bybit confirms payment
    ↓
Backend checks status
    ↓
If successful: Subscription activated
    ↓
Account unlocked
```

---

## Supported Currencies & Cryptos

### Pesapal - Currencies

- USD (US Dollar)
- KES (Kenyan Shilling)
- UGX (Ugandan Shilling)
- TZS (Tanzanian Shilling)
- RWF (Rwandan Franc)
- ZAR (South African Rand)
- GBP (British Pound)
- EUR (Euro)

### Pesapal - Payment Methods

**Cards:**
- Visa
- Mastercard
- American Express

**Mobile Money:**
- M-Pesa (Kenya)
- Airtel Money (Uganda, Kenya, Tanzania)
- Tigo Pesa (Tanzania)
- Vodacom M-Pesa (Tanzania)
- Airtel Zambia
- MTN Mobile Money (Uganda, Rwanda)

### Bybit - Cryptocurrencies

- BTC (Bitcoin)
- ETH (Ethereum)
- USDT (Tether)
- USDC (USD Coin)

---

## Testing

### Pesapal Test Mode

Use sandbox credentials for testing:

```bash
# In .env
PESAPAL_MODE=sandbox
PESAPAL_API_KEY=sandbox_api_key
PESAPAL_API_SECRET=sandbox_api_secret
```

Test users/cards:
- Visa Test Card: 4111111111111111
- Expiry: Any future date
- CVV: 123

### Bybit Test Mode

Use testnet for testing:

```bash
# In .env
BYBIT_TESTNET=true
BYBIT_API_KEY=testnet_key
BYBIT_API_SECRET=testnet_secret
```

Features:
- No real money
- All features available
- Instant transactions
- Easy debugging

---

## Security Considerations

✅ **Implemented**
- OAuth token handling
- HMAC signature verification
- Encrypted credential storage
- Secure API key handling
- Transaction verification

⚠️ **For Production**
- Use HTTPS/TLS only
- Store keys in .env (not code)
- Enable 2FA on accounts
- Monitor transaction logs
- Implement rate limiting
- Regular security audits
- Keep API keys rotated

---

## Troubleshooting

### Issue: "Invalid API Key"
**Solution:**
1. Verify key in Pesapal/Bybit dashboard
2. Check .env file has correct key
3. Restart backend after .env change
4. Test with curl: `curl http://localhost:5000/api/health`

### Issue: "Callback not received"
**Solution:**
1. Check webhook URL in Pesapal settings
2. For local testing, use ngrok
3. Verify firewall allows incoming requests
4. Check logs for webhook errors

### Issue: "Payment stuck on pending"
**Solution:**
1. Check Pesapal/Bybit dashboard for transaction
2. Verify amount matches
3. Check user email is correct
4. Manually trigger status check

### Issue: "Testnet not working"
**Solution:**
1. Verify BYBIT_TESTNET=true
2. Use testnet API key
3. Check internet connection
4. Restart backend

---

## Monitoring Payments

### Check Recent Pesapal Payments
```sql
SELECT * FROM pesapal_payments 
WHERE created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
ORDER BY created_at DESC;
```

### Check Recent Crypto Payments
```sql
SELECT * FROM crypto_payments 
WHERE created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
ORDER BY created_at DESC;
```

### Get Payment Statistics
```sql
SELECT 
  status,
  COUNT(*) as count,
  SUM(amount) as total
FROM pesapal_payments
GROUP BY status;
```

---

## Production Deployment

### Before Going Live

- [ ] Get production API keys
- [ ] Test all payment flows
- [ ] Setup webhook endpoints
- [ ] Enable HTTPS/TLS
- [ ] Configure backup payment method
- [ ] Setup monitoring & alerts
- [ ] Test error scenarios
- [ ] Document support process

### Switch to Production

```bash
# Update .env
PESAPAL_MODE=production
PESAPAL_API_KEY=production_key
PESAPAL_API_SECRET=production_secret

BYBIT_TESTNET=false
BYBIT_API_KEY=production_key
BYBIT_API_SECRET=production_secret

# Restart backend
systemctl restart trading-api
```

---

## Support & Resources

**Pesapal:**
- Website: https://www.pesapal.com/
- Documentation: https://docs.pesapal.com/
- Support: support@pesapal.com

**Bybit:**
- Website: https://www.bybit.com/
- API Docs: https://bybit-exchange.github.io/
- Support: support@bybit.com

---

## Summary

Your platform now supports:

✅ **Pesapal** (Cards + Mobile Money)
- 8+ African countries
- Multiple payment methods
- Instant settlement

✅ **Bybit** (Bitcoin + Ethereum)
- Global availability
- Crypto payments
- Testnet for development

**Total Coverage:** 200+ countries, 10+ payment methods! 🚀

---

## Quick Start Checklist

- [ ] Create Pesapal account
- [ ] Get API credentials
- [ ] Create Bybit account
- [ ] Get API credentials
- [ ] Update .env file
- [ ] Replace backend file
- [ ] Test in development
- [ ] Deploy to production
- [ ] Monitor payments

---

Questions? Check code comments in `integrated_backend_pesapal_bybit.py` for detailed implementation.
