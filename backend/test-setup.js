const config = require('./src/config');
const db = require('./src/config/database');

async function testSetup() {
  console.log('🧪 Testing backend setup...\n');
  
  try {
    // Test configuration loading
    console.log('📋 Configuration Test:');
    console.log(`   ✓ Port: ${config.port}`);
    console.log(`   ✓ Environment: ${config.nodeEnv}`);
    console.log(`   ✓ Database: ${config.database.host}:${config.database.port}/${config.database.name}`);
    console.log(`   ✓ JWT Secret: ${config.jwt.secret ? 'Configured' : 'Missing'}`);
    console.log(`   ✓ CORS Origins: ${config.cors.allowedOrigins.join(', ')}`);
    
    // Test database connection
    console.log('\n💾 Database Connection Test:');
    await db.connect();
    console.log('   ✓ Database connection successful');
    
    // Test table initialization
    console.log('\n🗃️  Database Tables Test:');
    await db.initializeTables();
    console.log('   ✓ All tables initialized successfully');
    
    console.log('\n✅ All tests passed! Backend is ready to run.');
    console.log('\n🚀 To start the server:');
    console.log('   npm run dev    # Development with auto-reload');
    console.log('   npm start      # Production mode');
    console.log('   npm run seed   # Add sample data');
    
  } catch (error) {
    console.error('\n❌ Setup test failed:', error.message);
    console.error('\n🔧 Possible solutions:');
    console.error('   1. Make sure MySQL is running');
    console.error('   2. Check database credentials in .env file');
    console.error('   3. Create the database: CREATE DATABASE alas_klasik_db;');
  } finally {
    await db.closeConnection();
    process.exit(0);
  }
}

testSetup();
