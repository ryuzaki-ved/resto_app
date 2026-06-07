const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const { sequelize } = require('./config/database');

// ----------------- Routes -----------------

const authRoutes = require('./routes/authRoutes');
const businessRoutes = require('./routes/businessRoutes');
const menuRoutes = require('./routes/menuRoutes');
const menuItemRoutes = require('./routes/menuItemRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const userRoutes = require('./routes/userRoutes');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  }
});

// ---------------------  Middleware --------------------

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// -------------------------- Attach the socket to every request ------------------------


app.use((req, res, next) => {
  req.io = io;
  next();
});

// ------------------------- All Routes ---------------------------------


app.use('/api/auth', authRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/menu-items', menuItemRoutes);
app.use('/api/menu-item', menuItemRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/users', userRoutes);

//  -------------------------- response check -----------------------------


app.get('/', (req, res) => {
  res.json({ message: 'Restaurant Management API Running ✅' });
});

// --------------------------- Initialize Socket.io --------------------------

// require socket initializer here to avoid require-order issues
const initializeSocket = require('./sockets/orderSocket');
if (typeof initializeSocket === 'function') {
  initializeSocket(io);
} else {
  console.warn('Socket initializer not a function:', typeof initializeSocket);
}

// --------------------------- Start the  Server -----------------------------


const PORT = process.env.PORT || 5000;

sequelize.authenticate()
  .then(() => {
    console.log('✅ Database connected');
    return sequelize.sync({ alter: true });
  })
  .then(() => {
    server.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('❌ Database connection failed:', error);
  });