"""
Backend API with Pesapal Payment & Bybit Cryptocurrency Integration
- Pesapal for card payments (African markets)
- Bybit for Bitcoin and crypto payments
- No Stripe, No Coinbase Commerce
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import os
import json
import requests
import hmac
import hashlib
from dotenv import load_dotenv

# Simple JWT without flask_jwt_extended
import jwt as pyjwt
from functools import wraps

load_dotenv()

# ==================== JWT DECORATOR ====================

def create_access_token(user_id, expires_in=30*24*3600):
    """Create JWT token"""
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(days=30),
        'iat': datetime.utcnow()
    }
    return pyjwt.encode(
        payload,
        os.getenv('JWT_SECRET_KEY', 'your-secret-key'),
        algorithm='HS256'
    )

def token_required(f):
    """Decorator to require JWT token"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(" ")[1]
            except IndexError:
                return jsonify({'success': False, 'error': 'Invalid token format'}), 401
        
        if not token:
            return jsonify({'success': False, 'error': 'Token is missing'}), 401
        
        try:
            data = pyjwt.decode(
                token,
                os.getenv('JWT_SECRET_KEY', 'your-secret-key'),
                algorithms=['HS256']
            )
            user_id = data['user_id']
        except:
            return jsonify({'success': False, 'error': 'Invalid token'}), 401
        
        return f(user_id, *args, **kwargs)
    
    return decorated

# ==================== CONFIGURATION ====================

app = Flask(__name__)
CORS(app)

# Database
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv(
    'DATABASE_URL', 
    'sqlite:///trading_app.db'
)
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Pesapal Configuration
PESAPAL_API_KEY = os.getenv('PESAPAL_API_KEY', '')
PESAPAL_API_SECRET = os.getenv('PESAPAL_API_SECRET', '')
PESAPAL_CONSUMER_KEY = os.getenv('PESAPAL_CONSUMER_KEY', '')
PESAPAL_CONSUMER_SECRET = os.getenv('PESAPAL_CONSUMER_SECRET', '')

# Bybit Configuration
BYBIT_API_KEY = os.getenv('BYBIT_API_KEY', '')
BYBIT_API_SECRET = os.getenv('BYBIT_API_SECRET', '')
BYBIT_TESTNET = os.getenv('BYBIT_TESTNET', 'true').lower() == 'true'

# ==================== DATABASE MODELS ====================

class User(db.Model):
    """User account model"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20))
    country = db.Column(db.String(100))
    
    is_active = db.Column(db.Boolean, default=False)
    email_verified = db.Column(db.Boolean, default=False)
    
    subscription_id = db.Column(db.Integer, db.ForeignKey('subscriptions.id'))
    subscription = db.relationship('Subscription', backref='user', uselist=False)
    
    broker_accounts = db.relationship('BrokerAccount', backref='user', cascade='all, delete-orphan')
    transactions = db.relationship('Transaction', backref='user', cascade='all, delete-orphan')
    crypto_payments = db.relationship('CryptoPayment', backref='user', cascade='all, delete-orphan')
    pesapal_payments = db.relationship('PesapalPayment', backref='user', cascade='all, delete-orphan')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'full_name': self.full_name,
            'phone': self.phone,
            'country': self.country,
            'is_active': self.is_active,
            'email_verified': self.email_verified,
            'subscription': self.subscription.to_dict() if self.subscription else None,
            'broker_accounts': [b.to_dict() for b in self.broker_accounts],
            'created_at': self.created_at.isoformat()
        }

class Broker(db.Model):
    """Supported brokers"""
    __tablename__ = 'brokers'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    code = db.Column(db.String(50), unique=True, nullable=False)
    logo_url = db.Column(db.String(255))
    website = db.Column(db.String(255))
    supported_platforms = db.Column(db.String(500))
    min_deposit = db.Column(db.Float, default=0)
    max_leverage = db.Column(db.Integer, default=50)
    is_active = db.Column(db.Boolean, default=True)
    
    accounts = db.relationship('BrokerAccount', backref='broker', cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'logo_url': self.logo_url,
            'website': self.website,
            'supported_platforms': json.loads(self.supported_platforms) if self.supported_platforms else [],
            'min_deposit': self.min_deposit,
            'max_leverage': self.max_leverage
        }

class BrokerAccount(db.Model):
    """User's broker account with MT5 credentials"""
    __tablename__ = 'broker_accounts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    broker_id = db.Column(db.Integer, db.ForeignKey('brokers.id'), nullable=False)
    
    account_number = db.Column(db.String(50), nullable=False)
    account_login = db.Column(db.String(50), nullable=False)
    password = db.Column(db.String(255), nullable=False)
    server = db.Column(db.String(100), nullable=False)
    
    leverage = db.Column(db.Integer, default=50)
    currency = db.Column(db.String(3), default='USD')
    account_type = db.Column(db.String(50))
    
    is_connected = db.Column(db.Boolean, default=False)
    is_primary = db.Column(db.Boolean, default=False)
    last_connected = db.Column(db.DateTime)
    
    connection_status = db.Column(db.String(50), default='pending')
    error_message = db.Column(db.String(500))
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self, include_credentials=False):
        data = {
            'id': self.id,
            'broker': self.broker.to_dict(),
            'account_number': self.account_number,
            'account_login': self.account_login,
            'server': self.server,
            'leverage': self.leverage,
            'currency': self.currency,
            'account_type': self.account_type,
            'is_connected': self.is_connected,
            'is_primary': self.is_primary,
            'connection_status': self.connection_status,
            'last_connected': self.last_connected.isoformat() if self.last_connected else None
        }
        return data

class Subscription(db.Model):
    """User subscription/license"""
    __tablename__ = 'subscriptions'
    
    id = db.Column(db.Integer, primary_key=True)
    
    plan_name = db.Column(db.String(50), nullable=False)
    plan_price = db.Column(db.Float, nullable=False)
    
    pesapal_reference = db.Column(db.String(100))
    bybit_reference = db.Column(db.String(100))
    
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime)
    renewal_date = db.Column(db.DateTime)
    canceled_at = db.Column(db.DateTime)
    
    status = db.Column(db.String(50), default='active')
    auto_renew = db.Column(db.Boolean, default=True)
    
    max_broker_accounts = db.Column(db.Integer, default=1)
    max_strategies = db.Column(db.Integer, default=1)
    api_calls_per_month = db.Column(db.Integer, default=10000)
    features = db.Column(db.String(500))
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'plan_name': self.plan_name,
            'plan_price': self.plan_price,
            'status': self.status,
            'started_at': self.started_at.isoformat(),
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'renewal_date': self.renewal_date.isoformat() if self.renewal_date else None,
            'auto_renew': self.auto_renew,
            'max_broker_accounts': self.max_broker_accounts,
            'max_strategies': self.max_strategies,
            'api_calls_per_month': self.api_calls_per_month,
            'features': json.loads(self.features) if self.features else []
        }

class Transaction(db.Model):
    """Payment transactions"""
    __tablename__ = 'transactions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(3), default='USD')
    type = db.Column(db.String(50))
    payment_method = db.Column(db.String(50))  # pesapal, bybit, etc
    
    reference_id = db.Column(db.String(100))
    
    status = db.Column(db.String(50), default='pending')
    error_message = db.Column(db.String(500))
    
    metadata = db.Column(db.String(500))
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'amount': self.amount,
            'currency': self.currency,
            'type': self.type,
            'payment_method': self.payment_method,
            'status': self.status,
            'created_at': self.created_at.isoformat(),
            'metadata': json.loads(self.metadata) if self.metadata else {}
        }

class PesapalPayment(db.Model):
    """Pesapal card/mobile money payments"""
    __tablename__ = 'pesapal_payments'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    pesapal_order_tracking_id = db.Column(db.String(100), unique=True)
    pesapal_merchant_reference = db.Column(db.String(100))
    
    plan_name = db.Column(db.String(50), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(3), default='KES')
    
    payment_method = db.Column(db.String(50))  # card, mobile_money
    
    status = db.Column(db.String(50), default='pending')
    status_code = db.Column(db.String(10))
    
    pesapal_response = db.Column(db.Text)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'pesapal_order_tracking_id': self.pesapal_order_tracking_id,
            'plan_name': self.plan_name,
            'amount': self.amount,
            'currency': self.currency,
            'status': self.status,
            'created_at': self.created_at.isoformat()
        }

class CryptoPayment(db.Model):
    """Bybit cryptocurrency payments"""
    __tablename__ = 'crypto_payments'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    bybit_order_id = db.Column(db.String(100), unique=True)
    bybit_client_id = db.Column(db.String(100))
    
    plan_name = db.Column(db.String(50), nullable=False)
    amount_usd = db.Column(db.Float, nullable=False)
    
    crypto_type = db.Column(db.String(10))  # BTC, ETH
    crypto_amount = db.Column(db.Float)
    wallet_address = db.Column(db.String(255))
    
    status = db.Column(db.String(50), default='pending')
    confirmations = db.Column(db.Integer, default=0)
    transaction_hash = db.Column(db.String(255))
    
    checkout_url = db.Column(db.String(500))
    expires_at = db.Column(db.DateTime)
    
    bybit_response = db.Column(db.Text)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'bybit_order_id': self.bybit_order_id,
            'plan_name': self.plan_name,
            'amount_usd': self.amount_usd,
            'crypto_type': self.crypto_type,
            'crypto_amount': self.crypto_amount,
            'status': self.status,
            'checkout_url': self.checkout_url,
            'created_at': self.created_at.isoformat()
        }

# ==================== PESAPAL INTEGRATION ====================

class PesapalPaymentProcessor:
    """Handles Pesapal API for card/mobile money payments"""
    
    def __init__(self, consumer_key, consumer_secret):
        self.consumer_key = consumer_key
        self.consumer_secret = consumer_secret
        self.base_url = "https://demo.pesapal.com"  # Use production URL in production
        self.oauth_token = None
    
    def get_oauth_token(self):
        """Get OAuth token from Pesapal"""
        try:
            auth = (self.consumer_key, self.consumer_secret)
            response = requests.get(
                f"{self.base_url}/api/oauth/authorize",
                auth=auth,
                timeout=10
            )
            response.raise_for_status()
            
            data = response.json()
            self.oauth_token = data.get('token')
            return self.oauth_token
        
        except Exception as e:
            print(f"Error getting Pesapal token: {e}")
            return None
    
    def post_order(self, 
                   amount,
                   currency,
                   description,
                   reference_id,
                   email,
                   phone_number=None):
        """Post an order to Pesapal"""
        
        if not self.oauth_token:
            self.get_oauth_token()
        
        try:
            headers = {
                'Authorization': f'Bearer {self.oauth_token}',
                'Content-Type': 'application/json'
            }
            
            payload = {
                "amount": str(amount),
                "currency": currency,
                "description": description,
                "reference_id": reference_id,
                "billing_address": {
                    "email_address": email,
                    "phone_number": phone_number or ""
                }
            }
            
            response = requests.post(
                f"{self.base_url}/api/transactions/initiate",
                json=payload,
                headers=headers,
                timeout=10
            )
            response.raise_for_status()
            
            data = response.json()
            
            return {
                'success': True,
                'order_tracking_id': data.get('order_tracking_id'),
                'redirect_url': data.get('redirect_url'),
                'merchant_reference': data.get('merchant_reference')
            }
        
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }
    
    def check_order_status(self, order_tracking_id):
        """Check payment status"""
        
        if not self.oauth_token:
            self.get_oauth_token()
        
        try:
            headers = {
                'Authorization': f'Bearer {self.oauth_token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.get(
                f"{self.base_url}/api/transactions/details/{order_tracking_id}",
                headers=headers,
                timeout=10
            )
            response.raise_for_status()
            
            data = response.json()
            
            return {
                'success': True,
                'order_tracking_id': data.get('order_tracking_id'),
                'status': data.get('status'),
                'amount': data.get('amount'),
                'currency': data.get('currency')
            }
        
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

# ==================== BYBIT INTEGRATION ====================

class BybitPaymentProcessor:
    """Handles Bybit Checkout API for cryptocurrency payments"""
    
    def __init__(self, api_key, api_secret, testnet=True):
        self.api_key = api_key
        self.api_secret = api_secret
        self.testnet = testnet
        self.base_url = "https://api-testnet.bybit.com" if testnet else "https://api.bybit.com"
    
    def create_payment(self, 
                      amount_usd,
                      user_email,
                      plan_name,
                      user_id):
        """Create Bybit payment checkout"""
        
        try:
            payload = {
                "merchantId": self.api_key,
                "merchantUid": f"user_{user_id}",
                "productName": f"Trading AI - {plan_name} Plan",
                "productDesc": f"Monthly subscription for {plan_name} plan",
                "amount": str(amount_usd),
                "walletType": "FUNDING",
                "accountType": "UNIFIED",
                "email": user_email,
                "timestamp": int(datetime.utcnow().timestamp() * 1000),
                "clientOrderId": f"order_{user_id}_{int(datetime.utcnow().timestamp())}"
            }
            
            # Sign request
            sign_str = "&".join([f"{k}={v}" for k, v in sorted(payload.items())])
            signature = hmac.new(
                self.api_secret.encode(),
                sign_str.encode(),
                hashlib.sha256
            ).hexdigest()
            
            payload['sign'] = signature
            
            response = requests.post(
                f"{self.base_url}/v3/wallet/payment-service/payment-link",
                json=payload,
                timeout=10
            )
            response.raise_for_status()
            
            data = response.json()
            
            if data.get('retCode') == 0:
                return {
                    'success': True,
                    'order_id': data['result'].get('orderId'),
                    'checkout_url': data['result'].get('checkoutUrl'),
                    'status': data['result'].get('orderStatus')
                }
            else:
                return {
                    'success': False,
                    'error': data.get('retMsg', 'Unknown error')
                }
        
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }
    
    def check_payment_status(self, order_id):
        """Check payment status"""
        
        try:
            timestamp = int(datetime.utcnow().timestamp() * 1000)
            
            query_string = f"merchantId={self.api_key}&orderId={order_id}&timestamp={timestamp}"
            signature = hmac.new(
                self.api_secret.encode(),
                query_string.encode(),
                hashlib.sha256
            ).hexdigest()
            
            response = requests.get(
                f"{self.base_url}/v3/wallet/payment-service/payment-records?{query_string}&sign={signature}",
                timeout=10
            )
            response.raise_for_status()
            
            data = response.json()
            
            if data.get('retCode') == 0 and data['result']:
                order = data['result'][0]
                
                return {
                    'success': True,
                    'order_id': order.get('orderId'),
                    'status': order.get('orderStatus'),
                    'amount': order.get('amount'),
                    'coin': order.get('coin')
                }
            else:
                return {
                    'success': False,
                    'error': 'Order not found'
                }
        
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

# Initialize payment processors
pesapal = PesapalPaymentProcessor(PESAPAL_CONSUMER_KEY, PESAPAL_CONSUMER_SECRET)
bybit = BybitPaymentProcessor(BYBIT_API_KEY, BYBIT_API_SECRET, BYBIT_TESTNET)

# ==================== AUTHENTICATION ENDPOINTS ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register new user"""
    try:
        data = request.json
        
        if not data.get('email') or not data.get('password') or not data.get('full_name'):
            return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'success': False, 'error': 'Email already registered'}), 409
        
        user = User(
            email=data['email'],
            full_name=data['full_name'],
            phone=data.get('phone'),
            country=data.get('country')
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.commit()
        
        token = create_access_token(user.id)
        
        return jsonify({
            'success': True,
            'message': 'User registered successfully',
            'access_token': token,
            'user': user.to_dict()
        }), 201
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.json
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'success': False, 'error': 'Missing credentials'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        
        if not user or not user.check_password(data['password']):
            return jsonify({'success': False, 'error': 'Invalid credentials'}), 401
        
        if not user.is_active:
            return jsonify({'success': False, 'error': 'Account not activated. Please complete payment.'}), 403
        
        token = create_access_token(user.id)
        
        return jsonify({
            'success': True,
            'access_token': token,
            'user': user.to_dict()
        }), 200
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== PESAPAL PAYMENT ENDPOINTS ====================

@app.route('/api/payment/plans', methods=['GET'])
def get_plans():
    """Get available subscription plans"""
    try:
        plans = {
            'starter': {
                'name': 'Starter',
                'price': 100,
                'currency': 'USD',
                'features': ['1 Broker', 'Basic Signals', 'Email Support']
            },
            'professional': {
                'name': 'Professional',
                'price': 299,
                'currency': 'USD',
                'features': ['3 Brokers', 'Advanced Signals', 'Priority Support']
            },
            'enterprise': {
                'name': 'Enterprise',
                'price': 999,
                'currency': 'USD',
                'features': ['Unlimited Brokers', 'AI Signals', 'Dedicated Support']
            }
        }
        
        return jsonify({
            'success': True,
            'plans': plans
        }), 200
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/payment/pesapal/initiate', methods=['POST'])
@token_required
def initiate_pesapal_payment(user_id):
    """Initiate Pesapal payment"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'success': False, 'error': 'User not found'}), 404
        
        data = request.json
        plan = data.get('plan')
        
        plan_prices = {
            'starter': 100,
            'professional': 299,
            'enterprise': 999
        }
        
        if plan not in plan_prices:
            return jsonify({'success': False, 'error': 'Invalid plan'}), 400
        
        amount = plan_prices[plan]
        merchant_ref = f"trading_{user.id}_{plan}_{int(datetime.utcnow().timestamp())}"
        
        result = pesapal.post_order(
            amount=amount,
            currency='USD',
            description=f'Trading AI {plan.capitalize()} Plan',
            reference_id=merchant_ref,
            email=user.email,
            phone_number=user.phone
        )
        
        if result['success']:
            # Save payment record
            payment = PesapalPayment(
                user_id=user_id,
                pesapal_merchant_reference=merchant_ref,
                pesapal_order_tracking_id=result['order_tracking_id'],
                plan_name=plan,
                amount=amount,
                currency='USD',
                status='pending'
            )
            
            db.session.add(payment)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'payment_id': payment.id,
                'order_tracking_id': result['order_tracking_id'],
                'redirect_url': result['redirect_url']
            }), 201
        else:
            return jsonify({
                'success': False,
                'error': result.get('error', 'Failed to create payment')
            }), 400
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/payment/pesapal/status/<int:payment_id>', methods=['GET'])
@token_required
def check_pesapal_status(user_id, payment_id):
    """Check Pesapal payment status"""
    try:
        payment = PesapalPayment.query.filter_by(
            id=payment_id,
            user_id=user_id
        ).first()
        
        if not payment:
            return jsonify({'success': False, 'error': 'Payment not found'}), 404
        
        status_result = pesapal.check_order_status(payment.pesapal_order_tracking_id)
        
        if status_result['success']:
            payment.status = status_result['status']
            payment.pesapal_response = json.dumps(status_result)
            
            # Activate subscription if confirmed
            if status_result['status'] == 'COMPLETED':
                plan_config = {
                    'starter': {'name': 'Starter', 'price': 100, 'brokers': 1, 'strategies': 1},
                    'professional': {'name': 'Professional', 'price': 299, 'brokers': 3, 'strategies': 5},
                    'enterprise': {'name': 'Enterprise', 'price': 999, 'brokers': 10, 'strategies': 50}
                }
                
                config = plan_config.get(payment.plan_name, plan_config['starter'])
                
                user = User.query.get(user_id)
                subscription = user.subscription if user.subscription else Subscription()
                
                subscription.plan_name = config['name']
                subscription.plan_price = config['price']
                subscription.status = 'active'
                subscription.started_at = datetime.utcnow()
                subscription.expires_at = datetime.utcnow() + timedelta(days=30)
                subscription.max_broker_accounts = config['brokers']
                subscription.max_strategies = config['strategies']
                subscription.features = json.dumps(['Activated'])
                
                db.session.add(subscription)
                user.subscription = subscription
                user.is_active = True
            
            db.session.commit()
            
            return jsonify({
                'success': True,
                'payment': payment.to_dict(),
                'status': status_result['status']
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': status_result.get('error')
            }), 400
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== BYBIT CRYPTO PAYMENT ENDPOINTS ====================

@app.route('/api/crypto/bybit/create-payment', methods=['POST'])
@token_required
def create_bybit_payment(user_id):
    """Create Bybit crypto payment"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'success': False, 'error': 'User not found'}), 404
        
        data = request.json
        plan = data.get('plan')
        
        plan_prices = {
            'starter': 100,
            'professional': 299,
            'enterprise': 999
        }
        
        if plan not in plan_prices:
            return jsonify({'success': False, 'error': 'Invalid plan'}), 400
        
        amount_usd = plan_prices[plan]
        
        result = bybit.create_payment(
            amount_usd=amount_usd,
            user_email=user.email,
            plan_name=plan.capitalize(),
            user_id=user_id
        )
        
        if result['success']:
            crypto_payment = CryptoPayment(
                user_id=user_id,
                bybit_order_id=result['order_id'],
                plan_name=plan,
                amount_usd=amount_usd,
                status='pending',
                checkout_url=result['checkout_url']
            )
            
            db.session.add(crypto_payment)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'payment_id': crypto_payment.id,
                'order_id': result['order_id'],
                'checkout_url': result['checkout_url']
            }), 201
        else:
            return jsonify({
                'success': False,
                'error': result.get('error', 'Failed to create payment')
            }), 400
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/crypto/bybit/status/<int:payment_id>', methods=['GET'])
@token_required
def check_bybit_status(user_id, payment_id):
    """Check Bybit payment status"""
    try:
        payment = CryptoPayment.query.filter_by(
            id=payment_id,
            user_id=user_id
        ).first()
        
        if not payment:
            return jsonify({'success': False, 'error': 'Payment not found'}), 404
        
        status_result = bybit.check_payment_status(payment.bybit_order_id)
        
        if status_result['success']:
            payment.status = status_result['status']
            payment.bybit_response = json.dumps(status_result)
            
            # Activate subscription if completed
            if status_result['status'] == 'SUCCESS':
                plan_config = {
                    'starter': {'name': 'Starter', 'price': 100, 'brokers': 1, 'strategies': 1},
                    'professional': {'name': 'Professional', 'price': 299, 'brokers': 3, 'strategies': 5},
                    'enterprise': {'name': 'Enterprise', 'price': 999, 'brokers': 10, 'strategies': 50}
                }
                
                config = plan_config.get(payment.plan_name, plan_config['starter'])
                
                user = User.query.get(user_id)
                subscription = user.subscription if user.subscription else Subscription()
                
                subscription.plan_name = config['name']
                subscription.plan_price = config['price']
                subscription.status = 'active'
                subscription.started_at = datetime.utcnow()
                subscription.expires_at = datetime.utcnow() + timedelta(days=30)
                subscription.max_broker_accounts = config['brokers']
                subscription.max_strategies = config['strategies']
                subscription.features = json.dumps(['Activated'])
                
                db.session.add(subscription)
                user.subscription = subscription
                user.is_active = True
            
            db.session.commit()
            
            return jsonify({
                'success': True,
                'payment': payment.to_dict(),
                'status': status_result['status']
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': status_result.get('error')
            }), 400
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== BROKERS ====================

@app.route('/api/brokers', methods=['GET'])
def get_brokers():
    """Get list of supported brokers"""
    try:
        brokers = Broker.query.filter_by(is_active=True).all()
        
        return jsonify({
            'success': True,
            'count': len(brokers),
            'brokers': [b.to_dict() for b in brokers]
        }), 200
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== ERROR HANDLERS ====================

@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({'success': False, 'error': 'Internal server error'}), 500

# ==================== HEALTH CHECK ====================

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'success': True,
        'status': 'healthy',
        'system': 'Trading AI Platform',
        'payment_methods': ['pesapal', 'bybit'],
        'timestamp': datetime.utcnow().isoformat()
    }), 200

# ==================== INITIALIZE DATABASE ====================

def init_db():
    """Initialize database with sample brokers"""
    with app.app_context():
        db.create_all()
        
        if Broker.query.count() == 0:
            brokers = [
                Broker(
                    name='FxPro',
                    code='fxpro',
                    logo_url='https://fxpro.com/logo.png',
                    website='https://www.fxpro.com',
                    supported_platforms='["MT5", "cTrader"]',
                    max_leverage=500
                ),
                Broker(
                    name='Exness',
                    code='exness',
                    logo_url='https://exness.com/logo.png',
                    website='https://www.exness.com',
                    supported_platforms='["MT5", "MT4"]',
                    max_leverage=1000
                ),
                Broker(
                    name='Alpari',
                    code='alpari',
                    logo_url='https://alpari.com/logo.png',
                    website='https://www.alpari.com',
                    supported_platforms='["MT5", "MT4"]',
                    max_leverage=500
                ),
                Broker(
                    name='Tickmill',
                    code='tickmill',
                    logo_url='https://tickmill.com/logo.png',
                    website='https://www.tickmill.com',
                    supported_platforms='["MT5", "MT4"]',
                    max_leverage=1000
                ),
                Broker(
                    name='IC Markets',
                    code='ic_markets',
                    logo_url='https://icmarkets.com/logo.png',
                    website='https://www.icmarkets.com',
                    supported_platforms='["MT5", "cTrader"]',
                    max_leverage=500
                ),
            ]
            
            for broker in brokers:
                db.session.add(broker)
            
            db.session.commit()
            print("✓ Brokers initialized")

if __name__ == '__main__':
    init_db()
    print("🚀 Starting Trading App API with Pesapal & Bybit")
    print("   Base URL: http://localhost:5000")
    print("   Payment Methods: Pesapal + Bybit Crypto")
    app.run(debug=True, port=5000)
