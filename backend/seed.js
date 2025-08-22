const db = require('./src/config/database');
const bcrypt = require('bcryptjs');

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');
  
  try {
    // Initialize tables first
    await db.initializeTables();
    console.log('✅ Database tables initialized');    // Check if data already exists
    const [existingUsers] = await db.pool.execute('SELECT COUNT(*) as count FROM users');
    if (existingUsers[0].count > 0) {
      console.log('⚠️  Database already contains data. Clearing existing data...');
      
      // Clear existing data in proper order (due to foreign key constraints)
      await db.pool.execute('DELETE FROM orders');
      await db.pool.execute('DELETE FROM services');
      await db.pool.execute('DELETE FROM users');
      
      console.log('✅ Existing data cleared');
    }

    // Seed users
    console.log('👥 Seeding users...');
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    const users = [
      {
        name: 'Admin User',
        email: 'admin@alasklasik.com',
        password: hashedPassword,
        phone: '+62812345678',
        address: 'Jl. Admin No. 1, Jakarta',
        role: 'admin'
      },
      {
        name: 'Employee One',
        email: 'employee1@alasklasik.com',
        password: hashedPassword,
        phone: '+62812345679',
        address: 'Jl. Employee No. 1, Jakarta',
        role: 'employee'      },
      {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: hashedPassword,
        phone: '+1 234 567 890',
        address: '123 Elm Street, Springfield',
        role: 'customer'
      },
      {
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: hashedPassword,
        phone: '+1 234 567 890',
        address: '123 Elm Street, Springfield',
        role: 'customer'
      },
      {
        name: 'Charlie Davis',
        email: 'charlie@example.com',
        password: hashedPassword,
        phone: '+1 234 567 890',
        address: '123 Elm Street, Springfield',
        role: 'customer'
      }
    ];

    for (const user of users) {
      await db.pool.execute(
        'INSERT INTO users (name, email, password, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
        [user.name, user.email, user.password, user.phone, user.address, user.role]
      );
    }    // Seed services
    console.log('🧽 Seeding services...');
    const services = [
      {
        name: 'Deep Clean',
        description: 'Pembersihan mendalam untuk sepatu kotor dan bernoda dengan formula pembersih khusus',
        price: 25000,
        duration: 60,
        category: 'cleaning'
      },
      {
        name: 'Hard Clean',
        description: 'Untuk sepatu berbahan kulit atau sulit dibersihkan dengan treatment khusus dan perawatan ekstra',
        price: 35000,
        duration: 90,
        category: 'cleaning'
      },
      {
        name: 'Treatment Sepatu',
        description: 'Perawatan sepatu meliputi pembersihan, conditioning, dan perlindungan bahan sepatu',
        price: 45000,
        duration: 120,
        category: 'maintenance'
      },
      {
        name: 'Fast Clean/Laser',
        description: 'Layanan pembersihan cepat dengan teknologi laser untuk hasil optimal dalam waktu singkat',
        price: 30000,
        duration: 30,
        category: 'cleaning'
      },
      {
        name: 'One Day',
        description: 'Layanan pembersihan selesai dalam satu hari dengan kualitas terjamin',
        price: 40000,
        duration: 480,
        category: 'cleaning'
      },
      {
        name: 'Express',
        description: 'Layanan pembersihan kilat untuk kebutuhan mendesak, selesai dalam 2-3 jam',
        price: 50000,
        duration: 180,
        category: 'cleaning'
      },
      {
        name: 'Whitening',
        description: 'Pemutihan sepatu putih yang menguning dengan formula pemutih khusus yang aman',
        price: 35000,
        duration: 90,
        category: 'restoration'
      },
      {
        name: 'Unyellowing',
        description: 'Menghilangkan noda kuning pada midsole sepatu putih dengan teknologi khusus',
        price: 45000,
        duration: 120,
        category: 'restoration'
      },
      {
        name: 'Repaint Canvas',
        description: 'Pengecatan ulang untuk sepatu canvas yang pudar atau berganti warna',
        price: 55000,
        duration: 240,
        category: 'restoration'
      },
      {
        name: 'Repaint Suede',
        description: 'Pengecatan dan restorasi khusus untuk sepatu berbahan suede',
        price: 65000,
        duration: 180,
        category: 'restoration'
      },
      {
        name: 'Repaint Leather',
        description: 'Pengecatan profesional untuk sepatu kulit dengan hasil seperti baru',
        price: 70000,
        duration: 240,
        category: 'restoration'
      },
      {
        name: 'Repaint Mid Sole',
        description: 'Pengecatan khusus bagian midsole sepatu untuk tampilan fresh dan bersih',
        price: 40000,
        duration: 120,
        category: 'restoration'
      },
      {
        name: 'Reglue Minor',
        description: 'Perbaikan lem ringan untuk bagian sepatu yang mulai terlepas',
        price: 25000,
        duration: 60,
        category: 'repair'
      },
      {
        name: 'Reglue Medium',
        description: 'Perbaikan lem menengah untuk kerusakan sole yang lebih serius',
        price: 40000,
        duration: 120,
        category: 'repair'
      },
      {
        name: 'Reglue Press Heels',
        description: 'Perbaikan khusus untuk heel sepatu wanita dengan teknik press profesional',
        price: 50000,
        duration: 180,
        category: 'repair'
      }
    ];

    const serviceIds = [];
    for (const service of services) {
      const [result] = await db.pool.execute(
        'INSERT INTO services (name, description, price, duration, category) VALUES (?, ?, ?, ?, ?)',
        [service.name, service.description, service.price, service.duration, service.category]
      );
      serviceIds.push(result.insertId);
    }    // Seed sample orders
    console.log('📋 Seeding sample orders...');
    const orders = [
      {
        order_number: `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-0001`,
        customer_name: 'Alice Johnson',
        customer_email: 'alice@example.com',
        customer_phone: '+1 234 567 890',
        customer_address: '123 Elm Street, Springfield',
        service_id: serviceIds[0], // Deep Clean
        shoe_type: 'Running Shoes',
        shoe_brand: 'Nike',
        shoe_color: 'White',
        status: 'completed',
        payment_status: 'paid',
        total_price: 25000,
        special_notes: 'Please be gentle with the laces'
      },
      {
        order_number: `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-0002`,
        customer_name: 'Bob Smith',
        customer_email: 'bob@example.com',
        customer_phone: '+1 234 567 890',
        customer_address: '123 Elm Street, Springfield',
        service_id: serviceIds[1], // Hard Clean
        shoe_type: 'Dress Shoes',
        shoe_brand: 'Clarks',
        shoe_color: 'Black',
        status: 'in_progress',
        payment_status: 'pending',
        total_price: 35000,
        special_notes: 'VIP customer'
      },
      {
        order_number: `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-0003`,
        customer_name: 'Charlie Davis',
        customer_email: 'charlie@example.com',
        customer_phone: '+1 234 567 890',
        customer_address: '123 Elm Street, Springfield',
        service_id: serviceIds[2], // Treatment Sepatu
        shoe_type: 'Sneakers',
        shoe_brand: 'Adidas',
        shoe_color: 'Red',
        status: 'pending',
        payment_status: 'pending',
        total_price: 45000,
        special_notes: null
      }
    ];

    for (const order of orders) {
      await db.pool.execute(
        `INSERT INTO orders (
          order_number, customer_name, customer_email, customer_phone, customer_address,
          service_id, shoe_type, shoe_brand, shoe_color, status, payment_status,
          total_price, special_notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.order_number, order.customer_name, order.customer_email, order.customer_phone,
          order.customer_address, order.service_id, order.shoe_type, order.shoe_brand,
          order.shoe_color, order.status, order.payment_status, order.total_price,
          order.special_notes
        ]
      );
    }    console.log('✅ Database seeding completed successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');    console.log('📊 Sample Data Created:');
    console.log('   👥 Users: 5 (1 admin, 1 employee, 3 customers)');
    console.log('   🧽 Services: 15 (Deep Clean, Hard Clean, Treatment, Fast Clean, Express, dll.)');
    console.log('   📋 Orders: 3 (various statuses)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔐 Login Credentials:');
    console.log('   Admin: admin@alasklasik.com / password123');
    console.log('   Employee: employee1@alasklasik.com / password123');
    console.log('   Customers: alice@example.com, bob@example.com, charlie@example.com / password123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await db.closeConnection();
    process.exit(0);
  }
}

// Run seeder
seedDatabase();
