require('dotenv').config();
const mysql = require('mysql2/promise');

async function testDatabase() {
  console.log('🧪 Testing database connection...');
  console.log('Database config:', {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD ? '***' : 'empty'
  });
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    
    console.log('✅ Database connection successful!');
    await connection.end();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('\n💡 Quick fixes:');
    console.log('1. Start MySQL service: net start mysql');
    console.log('2. Create database: mysql -u root -p -e "CREATE DATABASE alas_klasik_db;"');
    console.log('3. Check credentials in .env file');
  }
}

testDatabase();
