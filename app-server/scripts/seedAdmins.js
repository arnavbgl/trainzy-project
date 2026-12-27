import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../config/database.js';
import Admin from '../models/Admin.js';

dotenv.config();

const seedAdmins = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('🔗 Connected to MongoDB for admin seeding...');

    // Clear existing admins
    await Admin.deleteMany({});
    console.log('🗑️  Cleared existing admin data...');

    // Create admin users
    const admins = [
      {
        email: 'admin@trainzy.com',
        password: process.env.ADMIN_SEED_PASSWORD || 'change-me-before-seeding',
        name: 'Super Admin',
        role: 'admin'
      },
      {
        email: 'operator@trainzy.com', 
        password: process.env.ADMIN_SEED_PASSWORD || 'change-me-before-seeding',
        name: 'Operator User',
        role: 'operator'
      }
    ];

    console.log('👥 Creating admin users...');
    
    for (const adminData of admins) {
      const admin = new Admin(adminData);
      await admin.save();
      console.log(`✅ Created ${adminData.role}: ${adminData.email}`);
    }

    console.log('\n📊 Summary:');
    console.log(`• Admins created: ${admins.length}`);
    console.log('• Default password: password123');
    console.log('\n🎯 Admin Credentials:');
    console.log('• Super Admin: admin@trainzy.com / password123');
    console.log('• Operator: operator@trainzy.com / password123');

    console.log('\n🚀 Admin seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admins:', error);
    process.exit(1);
  }
};

seedAdmins(); 