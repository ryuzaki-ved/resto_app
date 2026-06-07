import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Loader, AlertCircle, Check, Smartphone,
  Building2, QrCode, Copy, ArrowLeft, Clock
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/Payment.css';

const API = APP_CONFIG.API_BASE_URL;

export default function PaymentPage({ business, onPaymentComplete }) {
  // reference used to silence unused prop warning
  void business;
  const navigate = useNavigate();
  const location = useLocation();

  const [paymentMethod, setPaymentMethod] = useState('qrcode');
  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [upiApps, setUpiApps] = useState([]);
  const [copied, setCopied] = useState('');
  const [timeLeft, setTimeLeft] = useState(null);

  const subscription = location.state?.subscription;
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    if (!subscription) navigate('/subscription');
  }, [subscription, navigate]);

  // ==================
  // COUNTDOWN TIMER
  // ==================
  useEffect(() => {
    if (!paymentData?.validUpto) return;
    const interval = setInterval(() => {
      const diff = Math.max(
        0,
        Math.floor((new Date(paymentData.validUpto) - new Date()) / 1000)
      );
      setTimeLeft(diff);
      if (diff <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [paymentData]);

  const formatTime = (seconds) => {
    if (!seconds) return '';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + 'h ' : ''}${m}m ${s}s`;
  };

  // ==================
  // FETCH UPI APPS
  // ==================
  const fetchUPIApps = async (txn, amount) => {
    try {
      const res = await fetch(
        `${API}/payments/upi-apps?txn=${txn}&amount=${amount}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) setUpiApps(data);
    } catch (err) {
      console.error(err);
      console.error('Failed to fetch UPI apps');
    }
  };

  // ==================
  // INITIATE PAYMENT
  // ==================
  const initiatePayment = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/payments/initiate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subscriptionId: subscription.id,
          paymentMethod
        })
      });
      const data = await res.json();

      if (res.ok) {
        setPaymentData(data.payment);
        if (paymentMethod === 'upi') {
          fetchUPIApps(data.payment.transactionId, data.payment.amount);
        }
      } else {
        setError(data.error || 'Error initiating payment');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // ==================
  // COMPLETE PAYMENT
  // ==================
  const completePayment = async () => {
    if (!referenceNumber.trim()) {
      setError('Please enter reference/transaction number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/payments/complete`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          paymentId: paymentData.id,
          referenceNumber
        })
      });
      const data = await res.json();

      if (res.ok) {
        onPaymentComplete?.(data.business);
        localStorage.setItem('business', JSON.stringify(data.business));
        setPaymentCompleted(true);
        setTimeout(() => navigate('/dashboard'), 2500);
      } else {
        setError(data.error || 'Error completing payment');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // ==================
  // COPY TO CLIPBOARD
  // ==================
  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  };

  if (!subscription) return null;

  return (
    <div className="payment-container">

      {/* ✅ Success Modal */}
      {paymentCompleted && (
        <div className="success-modal">
          <div className="success-content">
            <div className="success-icon-wrapper">
              <Check size={64} className="success-icon" />
            </div>
            <h2>Payment Successful! 🎉</h2>
            <p>Your <strong>{subscription.name}</strong> subscription is now active</p>
            <p style={{ fontSize: '14px', color: '#6b7280' }}>
              Redirecting to dashboard...
            </p>
            <Loader size={20} className="spinner" />
          </div>
        </div>
      )}

      <div className="payment-card">

        {/* Back Button */}
        <button
          type="button"
          className="back-btn"
          onClick={() => navigate('/subscription')}
        >
          <ArrowLeft size={16} /> Back to Plans
        </button>

        <h1>Complete Payment</h1>

        {/* Plan Summary */}
        <div className="plan-summary">
          <div className="plan-summary-row">
            <span>Plan</span>
            <strong>{subscription.name}</strong>
          </div>
          <div className="plan-summary-row">
            <span>Package</span>
            <span className="package-tag">Package {subscription.packageType}</span>
          </div>
          <div className="plan-summary-row">
            <span>Price</span>
            <strong>
              {subscription.price
                ? `₹${subscription.price}/month`
                : 'Price TBD'}
            </strong>
          </div>
          <div className="plan-summary-row">
            <span>Duration</span>
            <strong>30 days</strong>
          </div>
          <div className="plan-summary-row">
            <span>Staff Limit</span>
            <strong>
              {subscription.features?.userLimit === 999
                ? 'Unlimited'
                : subscription.features?.userLimit || 20}
            </strong>
          </div>
          <div className="plan-summary-row">
            <span>Menu Items</span>
            <strong>
              {subscription.features?.menuItemLimit === 999
                ? 'Unlimited'
                : subscription.features?.menuItemLimit || 50}
            </strong>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} /> {error}
            <button
              onClick={() => setError('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Step 1 — Select Payment Method */}
        {!paymentData ? (
          <>
            <div className="payment-methods">
              <h2>Select Payment Method</h2>
              {APP_CONFIG.PAYMENT_METHODS.map((m) => (
                <label key={m.id} className="method-radio">
                  <input
                    type="radio"
                    name="method"
                    value={m.id}
                    checked={paymentMethod === m.id}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className={`method-card ${paymentMethod === m.id ? 'selected' : ''}`}>
                    {m.id === 'qrcode' && <QrCode size={24} color="var(--primary-color)" />}
                    {m.id === 'upi' && <Smartphone size={24} color="var(--primary-color)" />}
                    {m.id === 'netbanking' && <Building2 size={24} color="var(--primary-color)" />}
                    <div>
                      <h3>{m.name}</h3>
                      <p>{m.description}</p>
                    </div>
                    {paymentMethod === m.id && (
                      <Check size={20} color="#10b981" style={{ marginLeft: 'auto' }} />
                    )}
                  </div>
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={initiatePayment}
              disabled={loading}
              className="proceed-button"
            >
              {loading
                ? <><Loader size={18} className="spinner" /> Processing...</>
                : `Proceed to Pay →`
              }
            </button>
          </>
        ) : (

          /* Step 2 — Payment Details */
          <div className="payment-details">
            <h2>Payment Details</h2>

            {/* Timer */}
            {timeLeft !== null && timeLeft > 0 && (
              <div className="payment-timer">
                <Clock size={16} />
                <span>Payment expires in: <strong>{formatTime(timeLeft)}</strong></span>
              </div>
            )}
            {timeLeft === 0 && (
              <div className="alert alert-error">
                ⏰ Payment link expired. Please go back and try again.
              </div>
            )}

            {/* Transaction Details */}
            <div className="detail-box">
              <div className="detail-item">
                <span>Amount:</span>
                <strong className="amount-highlight">₹{paymentData.amount}</strong>
              </div>
              <div className="detail-item">
                <span>Transaction ID:</span>
                <strong>{paymentData.transactionId}</strong>
                <button
                  type="button"
                  className="copy-btn"
                  onClick={() => copyText(paymentData.transactionId, 'txn')}
                >
                  {copied === 'txn' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            {/* QR Code */}
            {paymentMethod === 'qrcode' && paymentData.qrCode && (
              <div className="qr-section">
                <h3>Scan QR Code</h3>
                <div className="qr-wrapper">
                  <img
                    src={paymentData.qrCode}
                    alt="Payment QR"
                    className="qr-code"
                  />
                </div>
                <p className="note">Scan with any UPI app to pay</p>
                <div className="qr-steps">
                  <span>1. Open any UPI app</span>
                  <span>2. Scan QR code</span>
                  <span>3. Enter amount ₹{paymentData.amount}</span>
                  <span>4. Complete payment</span>
                </div>
              </div>
            )}

            {/* UPI Apps */}
            {paymentMethod === 'upi' && (
              <div className="upi-section">
                <h3>Pay via UPI Apps</h3>
                <div className="upi-apps">
                  {upiApps.map((app, idx) => (
                    <a
                      key={idx}
                      href={app.link}
                      className="upi-app"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="upi-icon">{app.icon}</span>
                      <span>{app.name}</span>
                    </a>
                  ))}
                </div>
                <div className="upi-id-box">
                  <span>UPI ID:</span>
                  <strong>{paymentData.upiId}</strong>
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => copyText(paymentData.upiId, 'upi')}
                  >
                    {copied === 'upi' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            )}

            {/* Net Banking */}
            {paymentMethod === 'netbanking' && paymentData.bankDetails && (
              <div className="bank-details">
                <h3>Net Banking Transfer</h3>
                <div className="detail-box">
                  <div className="detail-item">
                    <span>Bank:</span>
                    <strong>{paymentData.bankDetails.bankName}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Account No:</span>
                    <strong>{paymentData.bankDetails.accountNumber}</strong>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => copyText(paymentData.bankDetails.accountNumber, 'acc')}
                    >
                      {copied === 'acc' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="detail-item">
                    <span>IFSC:</span>
                    <strong>{paymentData.bankDetails.ifscCode}</strong>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => copyText(paymentData.bankDetails.ifscCode, 'ifsc')}
                    >
                      {copied === 'ifsc' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="detail-item">
                    <span>Account Name:</span>
                    <strong>{paymentData.bankDetails.accountName}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Reference Number */}
            <div className="reference-section">
              <label>Enter Transaction / Reference Number *</label>
              <input
                type="text"
                placeholder="e.g. TXN123456789"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
              />
              <p className="ref-note">
                Enter the reference number from your payment app after completing payment
              </p>
            </div>

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setPaymentData(null)}
                className="back-payment-btn"
              >
                ← Change Method
              </button>
              <button
                type="button"
                onClick={completePayment}
                disabled={loading || timeLeft === 0}
                className="confirm-button"
              >
                {loading
                  ? <><Loader size={18} className="spinner" /> Confirming...</>
                  : '✅ Confirm Payment'
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}