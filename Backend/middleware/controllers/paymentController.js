const { Payment, Business, Subscription, formatBusiness } = require('../../models');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');

// ==================
// GENERATE QR CODE
// ==================
const generateQRCode = async (paymentData) => {
  try {
    const upiString = `upi://pay?pa=managementapp@upi&pn=ManagementApp&am=${paymentData.amount}&tn=SUB-${paymentData.transactionId}&cu=INR`;
    return await QRCode.toDataURL(upiString, { width: 280, margin: 2 });
  } catch (error) {
    console.error('QR Code generation error:', error);
    return null;
  }
};

// ==================
// INITIATE PAYMENT (Admin only)
// ==================
const initiatePayment = async (req, res) => {
  try {
    const { subscriptionId, paymentMethod } = req.body;
    const businessId = req.businessId;

    if (!businessId) {
      return res.status(400).json({
        error: 'Business account required for payment'
      });
    }

    // Find subscription
    const subscription = await Subscription.findByPk(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    // Build payment data
    const transactionId = uuidv4();
    const paymentData = {
      business_id: businessId,
      subscription_id: subscriptionId,
      amount: subscription.price,
      payment_method: paymentMethod,
      payment_status: 'pending'
    };

    // Add method specific details
    if (paymentMethod === 'qrcode') {
      paymentData.qr_code = await generateQRCode({
        transactionId,
        amount: subscription.price
      });
    }

    if (paymentMethod === 'netbanking') {
      paymentData.bank_details = {
        bankName: 'HDFC Bank',
        accountNumber: '50200012345678',
        ifscCode: 'HDFC0001234',
        accountName: 'Management App Pvt Ltd'
      };
    }

    if (paymentMethod === 'upi') {
      paymentData.upi_id = 'managementapp@upi';
    }

    const payment = await Payment.create(paymentData);

    res.status(201).json({
      message: 'Payment initiated',
      payment: {
        id: payment.id,
        transactionId: payment.transaction_id,
        amount: parseFloat(payment.amount),
        paymentMethod: payment.payment_method,
        qrCode: payment.qr_code,
        bankDetails: payment.bank_details,
        upiId: payment.upi_id,
        validUpto: payment.valid_upto,
        status: payment.payment_status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// COMPLETE PAYMENT (Admin only)
// ==================
const completePayment = async (req, res) => {
  try {
    const { paymentId, referenceNumber } = req.body;
    const businessId = req.businessId;

    // Fixed security check — only own business payment
    const payment = await Payment.findOne({
      where: {
        id: paymentId,
        business_id: businessId  // ✅ security fix
      }
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    if (payment.payment_status === 'completed') {
      return res.status(400).json({ error: 'Payment already completed' });
    }

    // Mark payment as completed
    await payment.update({
      payment_status: 'completed',
      completed_at: new Date(),
      reference_number: referenceNumber
    });

    // Activate subscription for business
    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    await business.update({
      current_subscription_id: payment.subscription_id,
      subscription_start_date: new Date(),
      subscription_end_date: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000  // 30 days
      )
    });

    await business.reload({
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    res.json({
      message: 'Payment completed successfully',
      business: formatBusiness(business)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET PAYMENT HISTORY (Admin only)
// ==================
const getPaymentHistory = async (req, res) => {
  try {
    const businessId = req.businessId;

    if (!businessId) {
      return res.json([]);
    }

    const { startDate, endDate, status } = req.query;
    const where = { business_id: businessId };

    // Filter by status
    if (status) where.payment_status = status;

    // Filter by date range
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      where.created_at = { [Op.between]: [start, end] };
    }

    const payments = await Payment.findAll({
      where,
      include: [{ model: Subscription, as: 'subscription' }],
      order: [['created_at', 'DESC']]
    });

    // Return only safe fields
    res.json(
      payments.map((p) => ({
        id: p.id,
        transactionId: p.transaction_id,
        amount: parseFloat(p.amount),
        paymentMethod: p.payment_method,
        paymentStatus: p.payment_status,
        referenceNumber: p.reference_number,
        completedAt: p.completed_at,
        validUpto: p.valid_upto,
        createdAt: p.created_at,
        subscription: p.subscription
          ? {
              name: p.subscription.name,
              price: parseFloat(p.subscription.price),
              packageType: p.subscription.package_type
            }
          : null
      }))
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ALL PAYMENTS (Super Admin only)
// ==================
const getAllPayments = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;
    const where = {};

    if (status) where.payment_status = status;

    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      where.created_at = { [Op.between]: [start, end] };
    }

    const payments = await Payment.findAll({
      where,
      include: [
        { model: Subscription, as: 'subscription' },
        {
          model: Business,
          as: 'business',
          attributes: ['id', 'business_name', 'email']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    // Calculate total revenue
    const totalRevenue = payments
      .filter((p) => p.payment_status === 'completed')
      .reduce((sum, p) => sum + parseFloat(p.amount), 0)
      .toFixed(2);

    res.json({
      summary: {
        totalPayments: payments.length,
        totalRevenue,
        completedPayments: payments.filter(
          (p) => p.payment_status === 'completed'
        ).length,
        pendingPayments: payments.filter(
          (p) => p.payment_status === 'pending'
        ).length
      },
      payments: payments.map((p) => ({
        id: p.id,
        transactionId: p.transaction_id,
        amount: parseFloat(p.amount),
        paymentMethod: p.payment_method,
        paymentStatus: p.payment_status,
        referenceNumber: p.reference_number,
        completedAt: p.completed_at,
        createdAt: p.created_at,
        business: p.business
          ? {
              id: p.business.id,
              name: p.business.business_name,
              email: p.business.email
            }
          : null,
        subscription: p.subscription
          ? {
              name: p.subscription.name,
              packageType: p.subscription.package_type
            }
          : null
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET UPI APPS
// ==================
const getUPIApps = (req, res) => {
  const amount = req.query.amount || '';
  const txn = req.query.txn || '';
  const upiId = 'managementapp@upi';

  res.json([
    {
      name: 'Google Pay',
      icon: 'G',
      link: `tez://upi/pay?pa=${upiId}&am=${amount}&tn=${txn}`
    },
    {
      name: 'PhonePe',
      icon: 'P',
      link: `phonepe://pay?pa=${upiId}&am=${amount}&tn=${txn}`
    },
    {
      name: 'Paytm',
      icon: '₹',
      link: `paytmmp://pay?pa=${upiId}&am=${amount}&tn=${txn}`
    },
    {
      name: 'BHIM UPI',
      icon: 'B',
      link: `bhim://upi/pay?pa=${upiId}&am=${amount}&tn=${txn}`
    },
    {
      name: 'Amazon Pay',
      icon: 'A',
      link: `amazonpay://upi/pay?pa=${upiId}&am=${amount}&tn=${txn}`
    }
  ]);
};

// ==================
// GET PAYMENT SUMMARY (Admin)
// ==================
const getPaymentSummary = async (req, res) => {
  try {
    const businessId = req.businessId;

    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Check subscription expiry
    let daysLeft = null;
    let isExpired = false;
    let subscriptionWarning = null;

    if (business.subscription_end_date) {
      const now = new Date();
      const endDate = new Date(business.subscription_end_date);
      daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
      isExpired = daysLeft < 0;

      if (daysLeft <= 7 && daysLeft >= 0) {
        subscriptionWarning = `⚠️ Subscription expires in ${daysLeft} days!`;
      }
      if (isExpired) {
        subscriptionWarning = '❌ Subscription expired! Please renew immediately.';
      }
    }

    // Get last payment
    const lastPayment = await Payment.findOne({
      where: {
        business_id: businessId,
        payment_status: 'completed'
      },
      order: [['completed_at', 'DESC']]
    });

    res.json({
      currentSubscription: business.currentSubscription
        ? {
            name: business.currentSubscription.name,
            packageType: business.currentSubscription.package_type,
            price: parseFloat(business.currentSubscription.price)
          }
        : null,
      subscriptionStartDate: business.subscription_start_date,
      subscriptionEndDate: business.subscription_end_date,
      daysLeft,
      isExpired,
      subscriptionWarning,
      lastPayment: lastPayment
        ? {
            amount: parseFloat(lastPayment.amount),
            method: lastPayment.payment_method,
            completedAt: lastPayment.completed_at
          }
        : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  initiatePayment,
  completePayment,
  getPaymentHistory,
  getAllPayments,
  getUPIApps,
  getPaymentSummary
};