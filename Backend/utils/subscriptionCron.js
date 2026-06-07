const cron = require('node-cron');
const { Business, Subscription, User } = require('../models');
const { Op } = require('sequelize');
const nodemailer = require('nodemailer');

// ==================
// EMAIL TRANSPORTER
// ==================
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// ==================
// SEND EMAIL
// ==================
const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: `"Restaurant Management" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });
    console.log(`📧 Email sent to: ${to}`);
    return true;
  } catch (error) {
    console.error(`❌ Email failed to ${to}:`, error.message);
    return false;
  }
};

// ==================
// EMAIL TEMPLATES
// ==================
const getExpiryWarningEmail = (businessName, daysLeft, packageType) => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #4A0E0E; padding: 20px; text-align: center;">
        <h1 style="color: #D4AF37; margin: 0;">⚠️ Subscription Expiring Soon</h1>
      </div>
      <div style="padding: 30px; background-color: #FFF8F0;">
        <h2>Dear ${businessName},</h2>
        <p>Your <strong>Package ${packageType}</strong> subscription is expiring in 
        <strong style="color: #4A0E0E;">${daysLeft} days</strong>.</p>
        <p>To avoid any interruption to your restaurant management system, 
        please renew your subscription before it expires.</p>
        <div style="background-color: #fff; border: 2px solid #D4AF37; 
        border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #4A0E0E;">What happens if subscription expires?</h3>
          <ul>
            <li>❌ Cannot add new orders</li>
            <li>❌ Cannot add new staff</li>
            <li>❌ Cannot add new menu items</li>
            <li>✅ Existing data is safe</li>
          </ul>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL}/admin/subscription" 
          style="background-color: #4A0E0E; color: #D4AF37; padding: 15px 30px; 
          text-decoration: none; border-radius: 5px; font-size: 16px;">
            Renew Subscription Now
          </a>
        </div>
        <p style="color: #666; font-size: 12px;">
          If you have any questions, please contact our support team.
        </p>
      </div>
    </div>
  `;
};

const getExpiredEmail = (businessName, packageType) => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #8B0000; padding: 20px; text-align: center;">
        <h1 style="color: #fff; margin: 0;">❌ Subscription Expired</h1>
      </div>
      <div style="padding: 30px; background-color: #FFF8F0;">
        <h2>Dear ${businessName},</h2>
        <p>Your <strong>Package ${packageType}</strong> subscription has 
        <strong style="color: #8B0000;">expired today</strong>.</p>
        <p>Your restaurant management system is now in read-only mode. 
        Please renew immediately to continue operations.</p>
        <div style="background-color: #fff; border: 2px solid #8B0000; 
        border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #8B0000;">Currently disabled:</h3>
          <ul>
            <li>❌ Creating new orders</li>
            <li>❌ Adding staff members</li>
            <li>❌ Adding menu items</li>
            <li>❌ Updating settings</li>
          </ul>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL}/admin/subscription" 
          style="background-color: #8B0000; color: #fff; padding: 15px 30px; 
          text-decoration: none; border-radius: 5px; font-size: 16px;">
            Renew Now — Restore Access
          </a>
        </div>
      </div>
    </div>
  `;
};

// ==================
// CHECK EXPIRING SUBSCRIPTIONS
// ==================
const checkExpiringSubscriptions = async () => {
  try {
    console.log('🔍 Checking expiring subscriptions...');

    const now = new Date();

    // Find businesses expiring in 7, 3, or 1 days
    const warningDays = [7, 3, 1];

    for (const days of warningDays) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + days);
      targetDate.setHours(0, 0, 0, 0);

      const targetDateEnd = new Date(targetDate);
      targetDateEnd.setHours(23, 59, 59, 999);

      const expiringBusinesses = await Business.findAll({
        where: {
          subscription_end_date: {
            [Op.between]: [targetDate, targetDateEnd]
          },
          current_subscription_id: { [Op.ne]: null }
        },
        include: [
          { model: Subscription, as: 'currentSubscription' },
          {
            model: User,
            as: 'owner',
            attributes: ['email', 'first_name', 'last_name']
          }
        ]
      });

      for (const business of expiringBusinesses) {
        console.log(
          `⚠️ Business ${business.business_name} expires in ${days} days`
        );

        // Send warning email
        if (business.owner?.email) {
          await sendEmail(
            business.owner.email,
            `⚠️ Your subscription expires in ${days} day(s) - Action Required`,
            getExpiryWarningEmail(
              business.business_name,
              days,
              business.currentSubscription?.package_type
            )
          );
        }
      }
    }

    console.log('✅ Expiry warning check complete');
  } catch (error) {
    console.error('❌ Error checking expiring subscriptions:', error.message);
  }
};

// ==================
// CHECK EXPIRED SUBSCRIPTIONS
// ==================
const checkExpiredSubscriptions = async () => {
  try {
    console.log('🔍 Checking expired subscriptions...');

    const now = new Date();

    // Find businesses that expired today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const expiredBusinesses = await Business.findAll({
      where: {
        subscription_end_date: {
          [Op.between]: [todayStart, now]
        },
        current_subscription_id: { [Op.ne]: null }
      },
      include: [
        { model: Subscription, as: 'currentSubscription' },
        {
          model: User,
          as: 'owner',
          attributes: ['email', 'first_name', 'last_name']
        }
      ]
    });

    for (const business of expiredBusinesses) {
      console.log(`❌ Business ${business.business_name} subscription expired`);

      // Send expired email
      if (business.owner?.email) {
        await sendEmail(
          business.owner.email,
          `❌ Your subscription has expired - Renew Now`,
          getExpiredEmail(
            business.business_name,
            business.currentSubscription?.package_type
          )
        );
      }
    }

    console.log('✅ Expired subscription check complete');
  } catch (error) {
    console.error('❌ Error checking expired subscriptions:', error);
  }
};

// ==================
// START ALL CRON JOBS
// ==================
const startCronJobs = () => {
  // Run every day at 9:00 AM
  // Check subscriptions expiring in 7, 3, 1 days
  cron.schedule('0 9 * * *', async () => {
    console.log('⏰ Running daily subscription check - 9:00 AM');
    await checkExpiringSubscriptions();
    await checkExpiredSubscriptions();
  });

  // Run every day at 12:00 PM (noon)
  // Second check for expired subscriptions
  cron.schedule('0 12 * * *', async () => {
    console.log('⏰ Running noon subscription check - 12:00 PM');
    await checkExpiredSubscriptions();
  });

  console.log('✅ Cron jobs started');
  console.log('   📅 Daily expiry check: 9:00 AM');
  console.log('   📅 Daily expired check: 12:00 PM');
};

module.exports = { startCronJobs, checkExpiringSubscriptions, checkExpiredSubscriptions };