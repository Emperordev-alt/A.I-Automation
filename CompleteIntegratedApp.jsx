import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ==================== MAIN APP ====================

export default function TradingApp() {
  const [currentView, setCurrentView] = useState('landing');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [token, setToken] = useState(localStorage.getItem('access_token'));

  useEffect(() => {
    if (token) {
      verifyToken();
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      const response = await api.get('/auth/verify');
      setUser(response.data.user);
      
      if (response.data.user.is_active) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('payment');
      }
    } catch (err) {
      localStorage.removeItem('access_token');
      setToken(null);
      setCurrentView('landing');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    setToken(null);
    setUser(null);
    setCurrentView('landing');
  };

  return (
    <div className="trading-app">
      <style>{globalStyles}</style>
      
      {currentView === 'landing' && <LandingPage setCurrentView={setCurrentView} />}
      {currentView === 'register' && <RegisterPage setCurrentView={setCurrentView} setUser={setUser} setToken={setToken} />}
      {currentView === 'login' && <LoginPage setCurrentView={setCurrentView} setUser={setUser} setToken={setToken} />}
      {currentView === 'payment' && <PaymentPage user={user} setCurrentView={setCurrentView} setUser={setUser} />}
      {currentView === 'broker-selection' && <BrokerSelectionPage user={user} setCurrentView={setCurrentView} setUser={setUser} />}
      {currentView === 'dashboard' && <DashboardPage user={user} onLogout={handleLogout} setCurrentView={setCurrentView} />}
    </div>
  );
}

// ==================== LANDING PAGE ====================

function LandingPage({ setCurrentView }) {
  return (
    <div className="landing-page">
      <nav className="navbar">
        <div className="nav-container">
          <div className="logo">🤖 Trading AI</div>
          <div className="nav-buttons">
            <button onClick={() => setCurrentView('login')} className="btn btn-outline">Login</button>
            <button onClick={() => setCurrentView('register')} className="btn btn-primary">Get Started</button>
          </div>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <h1>AI-Powered Trading Automation</h1>
          <p>Connect your MT5 broker and let AI execute trades 24/7</p>
          <button onClick={() => setCurrentView('register')} className="btn btn-primary btn-large">
            Start Trading Today
          </button>
        </div>
      </section>

      <section className="features">
        <h2>Why Choose Trading AI?</h2>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>AI Signal Generation</h3>
            <p>Advanced technical analysis with machine learning</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🔗</div>
            <h3>Multi-Broker Support</h3>
            <p>Connect FxPro, Exness, Alpari & 5+ brokers</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Automated Trading</h3>
            <p>Execute trades automatically 24/7</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🛡️</div>
            <h3>Risk Management</h3>
            <p>Built-in stop loss and take profit controls</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💳</div>
            <h3>Easy Payment</h3>
            <p>Pesapal cards, mobile money, or crypto</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📈</div>
            <h3>Real-Time Analytics</h3>
            <p>Track performance with live dashboard</p>
          </div>
        </div>
      </section>

      <section className="pricing">
        <h2>Simple, Transparent Pricing</h2>
        <div className="pricing-grid">
          <PricingCard 
            name="Starter" 
            price="$100" 
            features={['1 Broker Account', 'Basic Signals', 'Email Support', '10K API Calls']}
          />
          <PricingCard 
            name="Professional" 
            price="$299" 
            features={['3 Broker Accounts', 'Advanced Signals', 'Priority Support', '100K API Calls']}
            recommended 
          />
          <PricingCard 
            name="Enterprise" 
            price="$999" 
            features={['Unlimited Brokers', 'AI Signals', '24/7 Support', 'Unlimited API Calls']}
          />
        </div>
      </section>

      <footer className="footer">
        <p>© 2024 Trading AI Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}

function PricingCard({ name, price, features, recommended }) {
  return (
    <div className={`pricing-card ${recommended ? 'recommended' : ''}`}>
      {recommended && <div className="recommended-badge">Most Popular</div>}
      <h3>{name}</h3>
      <div className="price">{price}<span>/month</span></div>
      <ul className="features">
        {features.map((feature, i) => (
          <li key={i}>✓ {feature}</li>
        ))}
      </ul>
      <button className="btn btn-primary btn-block">Get Started</button>
    </div>
  );
}

// ==================== REGISTRATION PAGE ====================

function RegisterPage({ setCurrentView, setUser, setToken }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    phone: '',
    country: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const response = await api.post('/auth/register', {
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name,
        phone: formData.phone,
        country: formData.country
      });

      localStorage.setItem('access_token', response.data.access_token);
      setToken(response.data.access_token);
      setUser(response.data.user);
      setCurrentView('payment');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <h2>Create Your Account</h2>
        <p className="auth-subtitle">Join thousands of successful traders</p>
        
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              required
              placeholder="John Doe"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Email Address *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="you@example.com"
              className="form-input"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+254712345678"
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>Country</label>
              <input
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                placeholder="Kenya"
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password *</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="••••••••"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Confirm Password *</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              placeholder="••••••••"
              className="form-input"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-large" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-link">
          Already have an account? <a onClick={() => setCurrentView('login')}>Login here</a>
        </p>

        <div className="auth-footer">
          <p>✓ Secure registration</p>
          <p>✓ Quick setup (2 minutes)</p>
          <p>✓ No hidden fees</p>
        </div>
      </div>
    </div>
  );
}

// ==================== LOGIN PAGE ====================

function LoginPage({ setCurrentView, setUser, setToken }) {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', formData);
      localStorage.setItem('access_token', response.data.access_token);
      setToken(response.data.access_token);
      setUser(response.data.user);
      setCurrentView(response.data.user.is_active ? 'dashboard' : 'payment');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <h2>Welcome Back</h2>
        <p className="auth-subtitle">Login to your Trading AI account</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="you@example.com"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="••••••••"
              className="form-input"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-large" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="auth-link">
          Don't have an account? <a onClick={() => setCurrentView('register')}>Sign up here</a>
        </p>
      </div>
    </div>
  );
}

// ==================== PAYMENT PAGE (PESAPAL & BYBIT) ====================

function PaymentPage({ user, setCurrentView, setUser }) {
  const [plans, setPlans] = useState({});
  const [selectedPlan, setSelectedPlan] = useState('starter');
  const [paymentMethod, setPaymentMethod] = useState('pesapal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentInitiated, setPaymentInitiated] = useState(false);
  const [checkStatusInterval, setCheckStatusInterval] = useState(null);
  const [currentPaymentId, setCurrentPaymentId] = useState(null);

  useEffect(() => {
    fetchPlans();
    return () => {
      if (checkStatusInterval) clearInterval(checkStatusInterval);
    };
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await api.get('/payment/plans');
      setPlans(response.data.plans);
    } catch (err) {
      setError('Failed to load plans');
    }
  };

  const handlePesapalPayment = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/payment/pesapal/initiate', {
        plan: selectedPlan
      });

      if (response.data.success) {
        setPaymentInitiated(true);
        setCurrentPaymentId(response.data.payment_id);
        
        // Redirect to Pesapal
        window.location.href = response.data.redirect_url;

        // Check status periodically
        const interval = setInterval(async () => {
          try {
            const statusRes = await api.get(
              `/payment/pesapal/status/${response.data.payment_id}`
            );

            if (statusRes.data.status === 'COMPLETED') {
              clearInterval(interval);
              setUser(statusRes.data.user);
              setCurrentView('broker-selection');
            }
          } catch (err) {
            console.error('Error checking status');
          }
        }, 5000);

        setCheckStatusInterval(interval);
      } else {
        setError(response.data.error || 'Failed to create payment');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBybitPayment = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/crypto/bybit/create-payment', {
        plan: selectedPlan
      });

      if (response.data.success) {
        setPaymentInitiated(true);
        setCurrentPaymentId(response.data.payment_id);
        
        // Open Bybit checkout in new window
        window.open(response.data.checkout_url, '_blank');

        // Check status periodically
        const interval = setInterval(async () => {
          try {
            const statusRes = await api.get(
              `/crypto/bybit/status/${response.data.payment_id}`
            );

            if (statusRes.data.status === 'SUCCESS') {
              clearInterval(interval);
              setUser(statusRes.data.user);
              setCurrentView('broker-selection');
            }
          } catch (err) {
            console.error('Error checking status');
          }
        }, 5000);

        setCheckStatusInterval(interval);
      } else {
        setError(response.data.error || 'Failed to create payment');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  if (paymentInitiated) {
    return (
      <div className="payment-page">
        <div className="payment-container">
          <div className="payment-processing">
            <div className="spinner"></div>
            <h2>Processing Your Payment</h2>
            <p>Please complete the payment in the window that opened.</p>
            {paymentMethod === 'pesapal' && (
              <p className="processing-note">You'll be redirected back to set up your broker connection once payment is confirmed.</p>
            )}
            {paymentMethod === 'bybit' && (
              <p className="processing-note">Send the crypto amount to complete payment. This may take a few minutes.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-page">
      <div className="payment-container">
        <h2>Activate Your Account</h2>
        <p className="subtitle">Choose a plan and payment method to get started</p>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Plan Selection */}
        <div className="payment-section">
          <h3>1. Select Your Plan</h3>
          <div className="plans-grid">
            {Object.entries(plans).map(([key, plan]) => (
              <div
                key={key}
                className={`plan-card ${selectedPlan === key ? 'selected' : ''}`}
                onClick={() => setSelectedPlan(key)}
              >
                <h4>{plan.name}</h4>
                <div className="plan-price">${plan.price}<span>/month</span></div>
                <ul className="plan-features">
                  {plan.features.slice(0, 3).map((feature, i) => (
                    <li key={i}>✓ {feature}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="payment-section">
          <h3>2. Choose Payment Method</h3>
          
          <div className="payment-methods">
            {/* Pesapal Option */}
            <div
              className={`payment-method ${paymentMethod === 'pesapal' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('pesapal')}
            >
              <div className="method-header">
                <div className="method-icon">💳</div>
                <div className="method-info">
                  <h4>Pesapal</h4>
                  <p>Cards & Mobile Money</p>
                </div>
              </div>
              <div className="method-details">
                <p>✓ Visa, Mastercard, AMEX</p>
                <p>✓ M-Pesa, Airtel Money</p>
                <p>✓ Instant processing</p>
              </div>
            </div>

            {/* Bybit Option */}
            <div
              className={`payment-method ${paymentMethod === 'bybit' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('bybit')}
            >
              <div className="method-header">
                <div className="method-icon">₿</div>
                <div className="method-info">
                  <h4>Bybit</h4>
                  <p>Cryptocurrency</p>
                </div>
              </div>
              <div className="method-details">
                <p>✓ Bitcoin (BTC)</p>
                <p>✓ Ethereum (ETH)</p>
                <p>✓ Global payments</p>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Button */}
        <div className="payment-section">
          <button
            onClick={paymentMethod === 'pesapal' ? handlePesapalPayment : handleBybitPayment}
            className="btn btn-primary btn-large btn-block"
            disabled={loading}
          >
            {loading ? (
              <>
              <span className="spinner-small"></span> Processing...
              </>
            ) : (
              `Pay ${plans[selectedPlan]?.price || '$100'} with ${paymentMethod === 'pesapal' ? 'Pesapal' : 'Bybit'}`
            )}
          </button>
        </div>

        {/* Security Info */}
        <div className="payment-security">
          <h4>🔒 Secure & Safe</h4>
          <p>✓ Pesapal: PCI DSS Certified</p>
          <p>✓ Bybit: Regulated Cryptocurrency Exchange</p>
          <p>✓ Your payment info is encrypted</p>
        </div>
      </div>
    </div>
  );
}

// ==================== BROKER SELECTION PAGE ====================

function BrokerSelectionPage({ user, setCurrentView, setUser }) {
  const [brokers, setBrokers] = useState([]);
  const [selectedBroker, setSelectedBroker] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [mt5Data, setMt5Data] = useState({
    account_login: '',
    password: '',
    server: '',
    account_number: '',
    account_type: 'Live'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchBrokers();
  }, []);

  const fetchBrokers = async () => {
    try {
      const response = await api.get('/brokers');
      setBrokers(response.data.brokers);
    } catch (err) {
      setError('Failed to load brokers');
    }
  };

  const handleMT5Change = (e) => {
    setMt5Data({ ...mt5Data, [e.target.name]: e.target.value });
  };

  const handleAddBroker = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.post('/broker-accounts', {
        broker_id: selectedBroker.id,
        ...mt5Data
      });

      setSuccess(`✓ Successfully connected ${selectedBroker.name}!`);
      setShowForm(false);
      setMt5Data({
        account_login: '',
        password: '',
        server: '',
        account_number: '',
        account_type: 'Live'
      });

      setTimeout(() => {
        setCurrentView('dashboard');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add broker account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="broker-page">
      <div className="broker-container">
        <h2>🔗 Connect Your MT5 Broker</h2>
        <p className="subtitle">Select your broker and enter MT5 credentials</p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="brokers-grid">
          {brokers.map(broker => (
            <div
              key={broker.id}
              className={`broker-card ${selectedBroker?.id === broker.id ? 'selected' : ''}`}
              onClick={() => {
                setSelectedBroker(broker);
                setShowForm(!showForm || selectedBroker?.id !== broker.id);
              }}
            >
              <div className="broker-info">
                <h3>{broker.name}</h3>
                <p className="broker-platforms">
                  {broker.supported_platforms.join(', ')}
                </p>
                <p className="broker-leverage">Leverage up to 1:{broker.max_leverage}</p>
              </div>
              <button className="btn btn-sm">
                {selectedBroker?.id === broker.id ? '✓ Selected' : 'Select'}
              </button>
            </div>
          ))}
        </div>

        {showForm && selectedBroker && (
          <div className="mt5-form">
            <h3>📝 Enter {selectedBroker.name} MT5 Credentials</h3>
            
            <form onSubmit={handleAddBroker}>
              <div className="form-row">
                <div className="form-group">
                  <label>Account Number</label>
                  <input
                    type="text"
                    name="account_number"
                    value={mt5Data.account_number}
                    onChange={handleMT5Change}
                    placeholder="e.g., 123456"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label>Account Type</label>
                  <select name="account_type" value={mt5Data.account_type} onChange={handleMT5Change} className="form-input">
                    <option value="Live">Live</option>
                    <option value="Demo">Demo</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>MT5 Login</label>
                <input
                  type="text"
                  name="account_login"
                  value={mt5Data.account_login}
                  onChange={handleMT5Change}
                  placeholder="Your MT5 login"
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label>MT5 Password</label>
                <input
                  type="password"
                  name="password"
                  value={mt5Data.password}
                  onChange={handleMT5Change}
                  placeholder="Your MT5 password"
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label>MT5 Server</label>
                <input
                  type="text"
                  name="server"
                  value={mt5Data.server}
                  onChange={handleMT5Change}
                  placeholder="e.g., FxProEU-MT5"
                  className="form-input"
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Connecting...' : '🔗 Connect Account'}
              </button>
            </form>

            <div className="security-note">
              <p>🔒 Your credentials are encrypted and stored securely</p>
              <p>⚠️ We never use your password except to connect to MT5</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== DASHBOARD PAGE ====================

function DashboardPage({ user, onLogout, setCurrentView }) {
  const [accounts, setAccounts] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard');
      setAccounts(response.data.broker_accounts || []);
      setSubscription(response.data.subscription);
    } catch (err) {
      console.error('Failed to load dashboard');
    }
  };

  const handleDeleteBroker = async (accountId) => {
    if (!window.confirm('Delete this broker account?')) return;

    try {
      await api.delete(`/broker-accounts/${accountId}`);
      setAccounts(accounts.filter(a => a.id !== accountId));
    } catch (err) {
      console.error('Failed to delete account');
    }
  };

  return (
    <div className="dashboard-page">
      <nav className="dashboard-nav">
        <div className="nav-brand">🤖 Trading AI</div>
        <div className="nav-right">
          <span className="user-info">
            <span className="user-name">{user?.full_name}</span>
            <span className="user-email">{user?.email}</span>
          </span>
          <button onClick={onLogout} className="btn btn-outline btn-small">Logout</button>
        </div>
      </nav>

      <div className="dashboard-container">
        <div className="dashboard-sidebar">
          <div className="sidebar-menu">
            <div 
              className={`menu-item ${activeTab === 'overview' ? 'active' : ''}`} 
              onClick={() => setActiveTab('overview')}
            >
              📊 Overview
            </div>
            <div 
              className={`menu-item ${activeTab === 'brokers' ? 'active' : ''}`} 
              onClick={() => setActiveTab('brokers')}
            >
              🔗 Brokers ({accounts.length})
            </div>
            <div 
              className={`menu-item ${activeTab === 'subscription' ? 'active' : ''}`} 
              onClick={() => setActiveTab('subscription')}
            >
              💳 Subscription
            </div>
            <div 
              className={`menu-item ${activeTab === 'signals' ? 'active' : ''}`} 
              onClick={() => setActiveTab('signals')}
            >
              📈 Signals
            </div>
          </div>
        </div>

        <div className="dashboard-content">
          {activeTab === 'overview' && (
            <div className="content-section">
              <h2>Welcome, {user?.full_name}! 👋</h2>
              
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-label">Account Status</div>
                  <div className="stat-value">
                    <span className="status-badge active">✓ Active</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Current Plan</div>
                  <div className="stat-value">{subscription?.plan_name || 'None'}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Connected Brokers</div>
                  <div className="stat-value">{accounts.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Renewal Date</div>
                  <div className="stat-value">
                    {subscription?.renewal_date 
                      ? new Date(subscription.renewal_date).toLocaleDateString()
                      : 'N/A'
                    }
                  </div>
                </div>
              </div>

              <div className="quick-actions">
                <h3>Quick Actions</h3>
                <button 
                  onClick={() => setCurrentView('broker-selection')}
                  className="btn btn-primary"
                >
                  + Add New Broker
                </button>
              </div>
            </div>
          )}

          {activeTab === 'brokers' && (
            <div className="content-section">
              <div className="section-header">
                <h2>Connected Brokers</h2>
                <button 
                  onClick={() => setCurrentView('broker-selection')}
                  className="btn btn-primary btn-small"
                >
                  + Add Broker
                </button>
              </div>

              {accounts.length === 0 ? (
                <div className="empty-state">
                  <p>📭 No brokers connected yet</p>
                  <button 
                    onClick={() => setCurrentView('broker-selection')}
                    className="btn btn-primary"
                  >
                    Connect Your First Broker
                  </button>
                </div>
              ) : (
                <div className="brokers-list">
                  {accounts.map(account => (
                    <div key={account.id} className="broker-item">
                      <div className="broker-details">
                        <h4>{account.broker.name}</h4>
                        <div className="details-row">
                          <span>Login:</span>
                          <code>{account.account_login}</code>
                        </div>
                        <div className="details-row">
                          <span>Server:</span>
                          <code>{account.server}</code>
                        </div>
                        <div className="details-row">
                          <span>Type:</span>
                          <span>{account.account_type}</span>
                        </div>
                      </div>
                      <div className="broker-status">
                        <div className={`status-badge ${account.is_connected ? 'connected' : 'disconnected'}`}>
                          {account.is_connected ? '🟢 Connected' : '🔴 Disconnected'}
                        </div>
                      </div>
                      <div className="broker-actions">
                        <button 
                          onClick={() => handleDeleteBroker(account.id)}
                          className="btn btn-danger btn-small"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'subscription' && (
            <div className="content-section">
              <h2>Subscription Details</h2>
              
              {subscription ? (
                <div className="subscription-details">
                  <div className="detail-card">
                    <h3>{subscription.plan_name} Plan</h3>
                    <div className="plan-details">
                      <div className="detail-row">
                        <span>Monthly Price:</span>
                        <strong>${subscription.plan_price}</strong>
                      </div>
                      <div className="detail-row">
                        <span>Status:</span>
                        <span className="status-active">✓ {subscription.status}</span>
                      </div>
                      <div className="detail-row">
                        <span>Started:</span>
                        <span>{new Date(subscription.started_at).toLocaleDateString()}</span>
                      </div>
                      <div className="detail-row">
                        <span>Renewal:</span>
                        <span>{new Date(subscription.renewal_date).toLocaleDateString()}</span>
                      </div>
                      <div className="detail-row">
                        <span>Max Brokers:</span>
                        <span>{subscription.max_broker_accounts}</span>
                      </div>
                      <div className="detail-row">
                        <span>API Calls:</span>
                        <span>{subscription.api_calls_per_month.toLocaleString()}/month</span>
                      </div>
                    </div>

                    {subscription.features && subscription.features.length > 0 && (
                      <div className="features">
                        <h4>Included Features:</h4>
                        <ul>
                          {subscription.features.map((feature, i) => (
                            <li key={i}>✓ {feature}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-muted">No active subscription</p>
              )}
            </div>
          )}

          {activeTab === 'signals' && (
            <div className="content-section">
              <h2>📈 Trading Signals</h2>
              <p className="text-muted">Real-time trading signals will appear here once MT5 is connected.</p>
              {accounts.length === 0 && (
                <div className="empty-state">
                  <p>Connect a broker to start receiving signals</p>
                  <button 
                    onClick={() => setCurrentView('broker-selection')}
                    className="btn btn-primary"
                  >
                    Connect Broker
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== GLOBAL STYLES ====================

const globalStyles = `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    background: linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%);
    color: #e0e0e0;
    min-height: 100vh;
  }

  .trading-app {
    width: 100%;
    min-height: 100vh;
  }

  /* ==================== BUTTONS ====================*/
  .btn {
    padding: 10px 20px;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.3s ease;
    text-decoration: none;
    display: inline-block;
  }

  .btn-primary {
    background: linear-gradient(135deg, #00D9A3 0%, #00b88a 100%);
    color: #0a0e27;
  }

  .btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 217, 163, 0.3);
  }

  .btn-outline {
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.2);
    color: #e0e0e0;
  }

  .btn-outline:hover {
    border-color: #00D9A3;
    color: #00D9A3;
  }

  .btn-danger {
    background: #FF6B6B;
    color: white;
  }

  .btn-danger:hover {
    background: #ff5555;
  }

  .btn-block {
    width: 100%;
  }

  .btn-large {
    padding: 14px 40px;
    font-size: 16px;
  }

  .btn-small {
    padding: 6px 12px;
    font-size: 12px;
  }

  .btn-sm {
    padding: 8px 16px;
    font-size: 13px;
  }

  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* ==================== FORMS ====================*/
  .form-group {
    margin-bottom: 20px;
  }

  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
  }

  .form-group label {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
    color: #888;
    font-weight: 500;
  }

  .form-input,
  select {
    width: 100%;
    padding: 12px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 6px;
    color: #e0e0e0;
    font-size: 14px;
    transition: all 0.3s ease;
  }

  .form-input:focus {
    outline: none;
    border-color: #00D9A3;
    background: rgba(0, 217, 163, 0.05);
    box-shadow: 0 0 10px rgba(0, 217, 163, 0.2);
  }

  /* ==================== ALERTS ====================*/
  .alert {
    padding: 12px 16px;
    border-radius: 6px;
    margin-bottom: 20px;
    font-size: 14px;
  }

  .alert-error {
    background: rgba(255, 107, 107, 0.1);
    border: 1px solid rgba(255, 107, 107, 0.3);
    color: #FF6B6B;
  }

  .alert-success {
    background: rgba(0, 217, 163, 0.1);
    border: 1px solid rgba(0, 217, 163, 0.3);
    color: #00D9A3;
  }

  /* ==================== LANDING PAGE ====================*/
  .navbar {
    padding: 20px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    position: sticky;
    top: 0;
    background: rgba(10, 14, 39, 0.95);
    backdrop-filter: blur(10px);
    z-index: 100;
  }

  .nav-container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .logo {
    font-size: 24px;
    font-weight: 700;
    color: #00D9A3;
  }

  .nav-buttons {
    display: flex;
    gap: 12px;
  }

  .hero {
    max-width: 1200px;
    margin: 0 auto;
    padding: 100px 20px;
    text-align: center;
  }

  .hero h1 {
    font-size: 48px;
    margin-bottom: 20px;
    background: linear-gradient(135deg, #00D9A3, #FFB400);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .hero p {
    font-size: 20px;
    color: #888;
    margin-bottom: 40px;
  }

  .features {
    max-width: 1200px;
    margin: 0 auto;
    padding: 60px 20px;
  }

  .features h2 {
    text-align: center;
    font-size: 32px;
    margin-bottom: 40px;
  }

  .feature-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 30px;
  }

  .feature-card {
    background: rgba(255, 255, 255, 0.04);
    padding: 30px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    text-align: center;
  }

  .feature-icon {
    font-size: 40px;
    margin-bottom: 15px;
  }

  .feature-card h3 {
    margin-bottom: 10px;
  }

  .feature-card p {
    color: #888;
    font-size: 14px;
  }

  .pricing {
    max-width: 1200px;
    margin: 0 auto;
    padding: 60px 20px;
    text-align: center;
  }

  .pricing h2 {
    font-size: 32px;
    margin-bottom: 40px;
  }

  .pricing-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 30px;
    margin-bottom: 40px;
  }

  .pricing-card {
    background: rgba(255, 255, 255, 0.04);
    padding: 40px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    text-align: center;
    transition: all 0.3s ease;
    position: relative;
  }

  .pricing-card:hover {
    transform: translateY(-10px);
    border-color: #00D9A3;
    background: rgba(0, 217, 163, 0.05);
  }

  .pricing-card.recommended {
    border-color: #00D9A3;
    background: rgba(0, 217, 163, 0.1);
    transform: scale(1.05);
  }

  .recommended-badge {
    position: absolute;
    top: -12px;
    left: 50%;
    transform: translateX(-50%);
    background: #00D9A3;
    color: #0a0e27;
    padding: 6px 16px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 700;
  }

  .price {
    font-size: 36px;
    font-weight: 700;
    color: #00D9A3;
    margin: 20px 0;
  }

  .price span {
    font-size: 16px;
    color: #888;
  }

  .features {
    list-style: none;
    margin: 30px 0;
    text-align: left;
  }

  .features li {
    padding: 10px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    color: #888;
  }

  .footer {
    text-align: center;
    padding: 40px 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    color: #888;
  }

  /* ==================== AUTH PAGES ====================*/
  .auth-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 20px;
  }

  .auth-container {
    background: rgba(255, 255, 255, 0.04);
    padding: 40px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    max-width: 450px;
    width: 100%;
  }

  .auth-container h2 {
    margin-bottom: 10px;
  }

  .auth-subtitle {
    color: #888;
    margin-bottom: 30px;
    font-size: 14px;
  }

  .auth-link {
    text-align: center;
    margin-top: 20px;
    color: #888;
  }

  .auth-link a {
    color: #00D9A3;
    cursor: pointer;
    text-decoration: underline;
  }

  .auth-footer {
    margin-top: 30px;
    padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    text-align: center;
  }

  .auth-footer p {
    font-size: 12px;
    color: #888;
    margin: 5px 0;
  }

  /* ==================== PAYMENT PAGE ====================*/
  .payment-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 20px;
  }

  .payment-container {
    background: rgba(255, 255, 255, 0.04);
    padding: 40px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    max-width: 900px;
    width: 100%;
  }

  .payment-container h2 {
    text-align: center;
    margin-bottom: 10px;
  }

  .payment-section {
    margin-bottom: 40px;
  }

  .payment-section h3 {
    margin-bottom: 20px;
    font-size: 16px;
  }

  .plans-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 20px;
    margin-bottom: 30px;
  }

  .plan-card {
    background: rgba(255, 255, 255, 0.04);
    padding: 20px;
    border-radius: 8px;
    border: 2px solid rgba(255, 255, 255, 0.08);
    cursor: pointer;
    transition: all 0.3s ease;
    text-align: center;
  }

  .plan-card:hover {
    border-color: rgba(0, 217, 163, 0.5);
    background: rgba(0, 217, 163, 0.05);
  }

  .plan-card.selected {
    border-color: #00D9A3;
    background: rgba(0, 217, 163, 0.1);
  }

  .plan-price {
    font-size: 28px;
    font-weight: 700;
    color: #00D9A3;
    margin: 15px 0;
  }

  .plan-price span {
    font-size: 14px;
    color: #888;
  }

  .plan-features {
    list-style: none;
    font-size: 13px;
    margin: 0;
    padding: 0;
  }

  .plan-features li {
    padding: 6px 0;
    color: #888;
  }

  .payment-methods {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 20px;
    margin-bottom: 30px;
  }

  .payment-method {
    background: rgba(255, 255, 255, 0.04);
    padding: 20px;
    border-radius: 8px;
    border: 2px solid rgba(255, 255, 255, 0.08);
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .payment-method:hover {
    border-color: rgba(0, 217, 163, 0.5);
    background: rgba(0, 217, 163, 0.05);
  }

  .payment-method.active {
    border-color: #00D9A3;
    background: rgba(0, 217, 163, 0.1);
  }

  .method-header {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-bottom: 15px;
  }

  .method-icon {
    font-size: 32px;
  }

  .method-info h4 {
    margin: 0;
    margin-bottom: 5px;
  }

  .method-info p {
    margin: 0;
    font-size: 12px;
    color: #888;
  }

  .method-details {
    text-align: left;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    padding-top: 12px;
  }

  .method-details p {
    font-size: 12px;
    color: #888;
    margin: 5px 0;
  }

  .payment-security {
    background: rgba(0, 217, 163, 0.05);
    padding: 20px;
    border-radius: 8px;
    border: 1px solid rgba(0, 217, 163, 0.2);
    text-align: center;
  }

  .payment-security h4 {
    color: #00D9A3;
    margin-bottom: 10px;
  }

  .payment-security p {
    font-size: 12px;
    color: #888;
    margin: 5px 0;
  }

  .payment-processing {
    text-align: center;
    padding: 60px 20px;
  }

  .spinner {
    border: 4px solid rgba(255, 255, 255, 0.1);
    border-top: 4px solid #00D9A3;
    border-radius: 50%;
    width: 50px;
    height: 50px;
    animation: spin 1s linear infinite;
    margin: 0 auto 20px;
  }

  .spinner-small {
    display: inline-block;
    border: 3px solid rgba(255, 255, 255, 0.1);
    border-top: 3px solid #00D9A3;
    border-radius: 50%;
    width: 16px;
    height: 16px;
    animation: spin 1s linear infinite;
    margin-right: 8px;
    vertical-align: middle;
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .processing-note {
    color: #888;
    font-size: 14px;
    margin-top: 10px;
  }

  .subtitle {
    text-align: center;
    color: #888;
    margin-bottom: 30px;
    font-size: 14px;
  }

  /* ==================== BROKER PAGE ====================*/
  .broker-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 20px;
  }

  .broker-container {
    background: rgba(255, 255, 255, 0.04);
    padding: 40px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    max-width: 1000px;
    width: 100%;
  }

  .broker-container h2 {
    text-align: center;
    margin-bottom: 10px;
  }

  .brokers-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin-bottom: 40px;
  }

  .broker-card {
    background: rgba(255, 255, 255, 0.04);
    padding: 20px;
    border-radius: 8px;
    border: 2px solid rgba(255, 255, 255, 0.08);
    text-align: center;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .broker-card:hover {
    border-color: rgba(0, 217, 163, 0.5);
    background: rgba(0, 217, 163, 0.05);
  }

  .broker-card.selected {
    border-color: #00D9A3;
    background: rgba(0, 217, 163, 0.1);
  }

  .broker-info h3 {
    margin-bottom: 10px;
  }

  .broker-platforms {
    font-size: 12px;
    color: #888;
    margin-bottom: 10px;
  }

  .broker-leverage {
    font-size: 12px;
    color: #00D9A3;
    margin-bottom: 15px;
  }

  .mt5-form {
    background: rgba(0, 217, 163, 0.05);
    padding: 30px;
    border-radius: 8px;
    border: 1px solid rgba(0, 217, 163, 0.2);
    margin-top: 30px;
  }

  .mt5-form h3 {
    margin-bottom: 20px;
  }

  .security-note {
    background: rgba(255, 255, 255, 0.04);
    padding: 15px;
    border-radius: 6px;
    margin-top: 20px;
    font-size: 12px;
    color: #888;
  }

  .security-note p {
    margin: 5px 0;
  }

  /* ==================== DASHBOARD ====================*/
  .dashboard-page {
    width: 100%;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .dashboard-nav {
    background: rgba(10, 14, 39, 0.95);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    padding: 15px 30px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .nav-brand {
    font-size: 20px;
    font-weight: 700;
    color: #00D9A3;
  }

  .nav-right {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .user-info {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-size: 13px;
  }

  .user-name {
    font-weight: 600;
    color: #e0e0e0;
  }

  .user-email {
    color: #888;
  }

  .dashboard-container {
    display: flex;
    flex: 1;
    max-width: 1400px;
    margin: 0 auto;
    width: 100%;
  }

  .dashboard-sidebar {
    width: 250px;
    padding: 30px 0;
    border-right: 1px solid rgba(255, 255, 255, 0.1);
    position: sticky;
    top: 60px;
    height: calc(100vh - 60px);
    overflow-y: auto;
  }

  .sidebar-menu {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 20px;
  }

  .menu-item {
    padding: 12px;
    cursor: pointer;
    border-radius: 6px;
    transition: all 0.3s ease;
    color: #888;
    font-size: 14px;
  }

  .menu-item:hover {
    background: rgba(255, 255, 255, 0.04);
    color: #e0e0e0;
  }

  .menu-item.active {
    background: rgba(0, 217, 163, 0.1);
    color: #00D9A3;
    border-left: 3px solid #00D9A3;
    padding-left: 9px;
  }

  .dashboard-content {
    flex: 1;
    padding: 30px;
  }

  .content-section {
    background: rgba(255, 255, 255, 0.04);
    padding: 30px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .content-section h2 {
    margin-bottom: 30px;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin-bottom: 40px;
  }

  .stat-card {
    background: rgba(255, 255, 255, 0.04);
    padding: 20px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .stat-label {
    font-size: 12px;
    color: #888;
    margin-bottom: 10px;
  }

  .stat-value {
    font-size: 28px;
    font-weight: 700;
    color: #00D9A3;
  }

  .status-badge {
    display: inline-block;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
  }

  .status-badge.active {
    background: rgba(0, 217, 163, 0.1);
    color: #00D9A3;
  }

  .status-badge.connected {
    background: rgba(0, 217, 163, 0.1);
    color: #00D9A3;
  }

  .status-badge.disconnected {
    background: rgba(255, 107, 107, 0.1);
    color: #FF6B6B;
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30px;
  }

  .empty-state {
    text-align: center;
    padding: 60px 20px;
    color: #888;
  }

  .empty-state p {
    margin-bottom: 20px;
    font-size: 16px;
  }

  .quick-actions {
    background: rgba(0, 217, 163, 0.05);
    padding: 20px;
    border-radius: 8px;
    border: 1px solid rgba(0, 217, 163, 0.2);
  }

  .quick-actions h3 {
    margin-bottom: 15px;
  }

  .brokers-list {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .broker-item {
    background: rgba(255, 255, 255, 0.04);
    padding: 20px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    gap: 20px;
    align-items: center;
    justify-content: space-between;
  }

  .broker-details {
    flex: 1;
  }

  .broker-details h4 {
    margin-bottom: 10px;
  }

  .details-row {
    display: flex;
    gap: 10px;
    font-size: 12px;
    color: #888;
    margin: 5px 0;
  }

  .details-row code {
    background: rgba(255, 255, 255, 0.04);
    padding: 2px 6px;
    border-radius: 3px;
    color: #00D9A3;
    font-family: 'Courier New', monospace;
  }

  .broker-status {
    text-align: center;
  }

  .broker-actions {
    display: flex;
    gap: 10px;
  }

  .subscription-details {
    max-width: 600px;
  }

  .detail-card {
    background: rgba(255, 255, 255, 0.04);
    padding: 30px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .detail-card h3 {
    margin-bottom: 20px;
  }

  .plan-details {
    margin-bottom: 30px;
  }

  .detail-row {
    display: flex;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }

  .detail-row span {
    color: #888;
  }

  .detail-row strong {
    color: #00D9A3;
  }

  .status-active {
    color: #00D9A3;
    font-weight: 600;
  }

  .features {
    margin-top: 30px;
    padding-top: 30px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }

  .features h4 {
    margin-bottom: 15px;
  }

  .features ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .features ul li {
    padding: 8px 0;
    color: #888;
    font-size: 14px;
  }

  .text-muted {
    color: #888;
  }

  /* ==================== RESPONSIVE ====================*/
  @media (max-width: 768px) {
    .feature-grid,
    .pricing-grid,
    .plans-grid,
    .brokers-grid,
    .stats-grid,
    .payment-methods {
      grid-template-columns: 1fr;
    }

    .form-row {
      grid-template-columns: 1fr;
    }

    .dashboard-container {
      flex-direction: column;
    }

    .dashboard-sidebar {
      width: 100%;
      border-right: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding: 15px 0;
      height: auto;
      position: static;
    }

    .sidebar-menu {
      flex-direction: row;
      overflow-x: auto;
    }

    .nav-buttons {
      flex-direction: column;
      gap: 8px;
    }

    .broker-item {
      flex-direction: column;
      align-items: flex-start;
      gap: 15px;
    }

    .broker-actions {
      width: 100%;
    }

    .broker-actions .btn {
      flex: 1;
    }

    .nav-right {
      flex-direction: column;
      gap: 10px;
    }

    .user-info {
      align-items: flex-start;
    }

    .hero h1 {
      font-size: 36px;
    }

    .pricing-card.recommended {
      transform: scale(1);
    }
  }
`;

