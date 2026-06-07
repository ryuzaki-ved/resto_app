const initializeSocket = (io) => {
  console.log('🔌 Socket.io initialized');

  io.on('connection', (socket) => {
    console.log(`✅ Client connected: ${socket.id}`);

    // ==================
    // JOIN BUSINESS ROOM
    // ==================
    socket.on('join_business', (businessId) => {
      if (!businessId) {
        socket.emit('error', { message: 'Business ID required' });
        return;
      }

      // Leave all previous rooms
      socket.rooms.forEach((room) => {
        if (room !== socket.id) {
          socket.leave(room);
        }
      });

      // Join business room
      const room = `business_${businessId}`;
      socket.join(room);
      console.log(`📌 Socket ${socket.id} joined room: ${room}`);

      socket.emit('joined', {
        message: `Joined business room ${businessId}`,
        room
      });
    });

    // ==================
    // JOIN ROLE ROOM
    // ==================
    socket.on('join_role', ({ businessId, role }) => {
      if (!businessId || !role) {
        socket.emit('error', { message: 'Business ID and role required' });
        return;
      }

      // Join role specific room
      // Example: business_1_kitchen, business_1_admin, business_1_waiter
      const roleRoom = `business_${businessId}_${role}`;
      socket.join(roleRoom);
      console.log(`👤 Socket ${socket.id} joined role room: ${roleRoom}`);

      socket.emit('role_joined', {
        message: `Joined ${role} room`,
        room: roleRoom
      });
    });

    // ==================
    // WAITER — NEW ORDER
    // ==================
    socket.on('order_placed', ({ businessId, order }) => {
      if (!businessId || !order) return;

      // Notify kitchen staff
      io.to(`business_${businessId}_kitchen_staff`).emit('new_order', {
        message: `🔔 New Order #${order.orderNumber} - Table ${order.tableNumber}`,
        order
      });

      // Notify admin
      io.to(`business_${businessId}_admin`).emit('new_order', {
        message: `🔔 New Order #${order.orderNumber} - Table ${order.tableNumber}`,
        order
      });

      console.log(`🍽️ New order placed: ${order.orderNumber}`);
    });

    // ==================
    // KITCHEN — ORDER STATUS UPDATE
    // ==================
    socket.on('kitchen_update', ({ businessId, order, status }) => {
      if (!businessId || !order) return;

      if (status === 'ready') {
        // Notify admin that order is ready
        io.to(`business_${businessId}_admin`).emit('order_ready', {
          message: `✅ Order #${order.orderNumber} - Table ${order.tableNumber} is Ready!`,
          order
        });

        // Notify waiter to serve
        io.to(`business_${businessId}_waiter`).emit('order_ready', {
          message: `✅ Order #${order.orderNumber} - Table ${order.tableNumber} is Ready!`,
          order
        });
      }

      if (status === 'preparing') {
        // Notify waiter order is being prepared
        io.to(`business_${businessId}_waiter`).emit('order_preparing', {
          message: `👨‍🍳 Order #${order.orderNumber} is being prepared`,
          order
        });
      }

      if (status === 'cancelled') {
        // Notify everyone
        io.to(`business_${businessId}`).emit('order_cancelled', {
          message: `❌ Order #${order.orderNumber} has been cancelled`,
          order
        });
      }

      console.log(`🔄 Order ${order.orderNumber} status: ${status}`);
    });

    // ==================
    // ADMIN — BILL GENERATED
    // ==================
    socket.on('bill_generated', ({ businessId, order }) => {
      if (!businessId || !order) return;

      // Notify waiter
      io.to(`business_${businessId}_waiter`).emit('bill_generated', {
        message: `💰 Bill generated for Table ${order.tableNumber}`,
        order
      });

      // Notify kitchen for records
      io.to(`business_${businessId}_kitchen_staff`).emit('order_billed', {
        message: `✅ Order #${order.orderNumber} completed and billed`,
        order
      });

      console.log(`💰 Bill generated for order: ${order.orderNumber}`);
    });

    // ==================
    // PING — CONNECTION CHECK
    // ==================
    socket.on('ping', () => {
      socket.emit('pong', {
        message: 'Connection is alive',
        timestamp: new Date()
      });
    });

    // ==================
    // DISCONNECT
    // ==================
    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });
};

module.exports = initializeSocket;