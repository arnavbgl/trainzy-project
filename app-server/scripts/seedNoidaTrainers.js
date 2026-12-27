import mongoose from 'mongoose';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
import { config } from 'dotenv';

// Load environment variables
config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/trenzy');
    console.log('MongoDB connected...');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

// Noida coordinates and nearby areas
const noidaLocations = [
  { name: "Sector 18, Noida", coords: [77.3271, 28.5692] },
  { name: "Sector 62, Noida", coords: [77.3648, 28.6137] },
  { name: "Sector 15, Noida", coords: [77.3128, 28.5788] },
  { name: "Sector 37, Noida", coords: [77.3444, 28.5726] },
  { name: "Sector 50, Noida", coords: [77.3667, 28.5706] },
  { name: "Sector 76, Noida", coords: [77.3813, 28.5751] },
  { name: "Greater Noida", coords: [77.5062, 28.4743] },
  { name: "Sector 135, Noida", coords: [77.3890, 28.4987] },
  { name: "Sector 104, Noida", coords: [77.3734, 28.5448] },
  { name: "Sector 121, Noida", coords: [77.3890, 28.5130] }
];

// Sample data arrays
const firstNames = [
  'Rahul', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Anita', 'Rohit', 'Kavya', 'Arjun', 'Meera',
  'Rajesh', 'Pooja', 'Sandeep', 'Nisha', 'Varun', 'Ritu', 'Karan', 'Simran', 'Ajay', 'Deepika',
  'Sanjay', 'Rekha', 'Manoj', 'Sunita', 'Ravi', 'Geeta', 'Suresh', 'Neha', 'Anil', 'Shweta',
  'Vishal', 'Manisha', 'Nitin', 'Preeti', 'Ashish', 'Rina', 'Gaurav', 'Sonia', 'Pankaj', 'Monika',
  'Abhishek', 'Sapna', 'Sachin', 'Jyoti', 'Vivek', 'Pallavi', 'Mohit', 'Shruti', 'Naveen', 'Komal'
];

const lastNames = [
  'Sharma', 'Gupta', 'Singh', 'Kumar', 'Verma', 'Agarwal', 'Jain', 'Mittal', 'Tiwari', 'Yadav',
  'Chopra', 'Malhotra', 'Bansal', 'Aggarwal', 'Saxena', 'Rastogi', 'Srivastava', 'Pandey', 'Mishra', 'Arora',
  'Kapoor', 'Bhatia', 'Goel', 'Sinha', 'Goyal', 'Joshi', 'Tyagi', 'Chauhan', 'Thakur', 'Dubey'
];

const specializations = [
  ['Weight Loss', 'Cardio Training'],
  ['Muscle Building', 'Strength Training'],
  ['Yoga', 'Meditation'],
  ['CrossFit', 'HIIT Training'],
  ['Personal Training', 'Nutrition Coaching'],
  ['Pilates', 'Flexibility Training'],
  ['Functional Training', 'Sports Conditioning'],
  ['Dance Fitness', 'Zumba'],
  ['Martial Arts', 'Self Defense'],
  ['Bodybuilding', 'Competition Prep'],
  ['Rehabilitation', 'Injury Prevention'],
  ['Senior Fitness', 'Low Impact Training'],
  ['Prenatal Fitness', 'Postnatal Recovery'],
  ['Athletic Training', 'Performance Enhancement'],
  ['Calisthenics', 'Bodyweight Training']
];

const certifications = [
  'ACSM Certified Personal Trainer',
  'NASM Certified Personal Trainer',
  'ACE Personal Trainer Certification',
  'ISSA Fitness Trainer',
  'Yoga Alliance RYT 200',
  'CrossFit Level 1 Trainer',
  'Precision Nutrition Coach',
  'TRX Suspension Training',
  'Pilates Method Alliance',
  'Functional Movement Screen (FMS)'
];

const titles = [
  'Certified Personal Trainer',
  'Fitness Coach',
  'Yoga Instructor',
  'Strength & Conditioning Coach',
  'Wellness Expert',
  'Nutrition & Fitness Coach',
  'CrossFit Trainer',
  'Pilates Instructor',
  'Dance Fitness Instructor',
  'Sports Performance Coach'
];

const heroHeadlines1 = [
  'Transform Your Body',
  'Unlock Your Potential',
  'Achieve Peak Fitness',
  'Sculpt Your Dreams',
  'Empower Your Journey',
  'Ignite Your Strength',
  'Elevate Your Fitness',
  'Master Your Body',
  'Discover Your Power',
  'Build Your Legacy',
  'Conquer Your Goals',
  'Unleash Your Beast',
  'Define Your Limits',
  'Forge Your Future',
  'Create Your Victory',
  'Shape Your Destiny',
  'Fuel Your Fire',
  'Craft Your Success',
  'Dominate Your Workout',
  'Perfect Your Form'
];

const heroHeadlines2 = [
  'Achieve Your Fitness Goals',
  'With Expert Guidance',
  'Through Proven Methods',
  'Beyond Your Imagination',
  'With Personalized Training',
  'Through Dedicated Coaching',
  'With Scientific Approach',
  'One Rep at a Time',
  'Through Consistent Effort',
  'With Professional Support',
  'Beyond All Limits',
  'Through Smart Training',
  'With Passion & Dedication',
  'Step by Step',
  'Through Holistic Wellness',
  'With Cutting-Edge Techniques',
  'Through Mind-Body Connection',
  'With Results That Last',
  'Through Expert Nutrition',
  'With Customized Programs'
];

const bioTemplates = [
  "Passionate fitness professional with {years} years of experience helping clients transform their lives. I specialize in {specialization} and believe in creating sustainable, enjoyable fitness journeys. My approach combines evidence-based training with motivational coaching to help you achieve lasting results.",
  
  "With {years} years in the fitness industry, I've dedicated my career to helping people discover their strength. My expertise in {specialization} allows me to create personalized programs that fit your lifestyle. I believe fitness should be empowering, not intimidating.",
  
  "Certified trainer with {years} years of experience transforming bodies and minds. I'm passionate about {specialization} and use a holistic approach that addresses both physical and mental wellness. Every client's journey is unique, and I'm here to guide you through yours.",
  
  "For the past {years} years, I've been helping clients break through barriers and achieve their fitness dreams. My specialization in {specialization} combined with my coaching philosophy of 'progress over perfection' has helped hundreds reach their goals.",
  
  "Fitness enthusiast turned professional trainer with {years} years of experience. I believe that fitness is a journey, not a destination. My expertise in {specialization} helps me create programs that are challenging yet achievable, keeping you motivated every step of the way.",
  
  "With {years} years of experience in fitness coaching, I've learned that every body is different. My approach to {specialization} is personalized and adaptive. I'm not just your trainer - I'm your partner in this transformation journey.",
  
  "Professional trainer with {years} years of experience helping people discover their potential. I specialize in {specialization} and believe in making fitness accessible to everyone. My goal is to help you build not just a stronger body, but also unshakeable confidence.",
  
  "Having spent {years} years in the fitness industry, I understand that real change comes from within. My expertise in {specialization} is complemented by my focus on building healthy habits that last a lifetime. Let's make your fitness goals a reality together.",
  
  "Certified fitness professional with {years} years of experience in transforming lives through movement. My passion for {specialization} drives me to constantly innovate and adapt my training methods. I believe in celebrating every victory, no matter how small.",
  
  "With {years} years of dedication to fitness coaching, I've helped clients of all levels achieve their goals. My specialization in {specialization} allows me to create effective, safe programs. I'm committed to making your fitness journey both successful and enjoyable."
];

const heroImages1 = [
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1549476464-37392f717541?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1506629905607-d52b4d0048a2?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1594737625785-a6cbdabd333c?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&h=600&fit=crop&auto=format'
];

const heroImages2 = [
  'https://images.unsplash.com/photo-1517963879433-6ad2b056d712?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1550345332-09e3ac987658?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1506629905607-d52b4d0048a2?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1518593024-1e5e23de8195?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1596357395217-80de13130e92?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1485727749690-d091e8284ef3?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1594737625785-a6cbdabd333c?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=600&fit=crop&auto=format'
];

const listingImages = [
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1549476464-37392f717541?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1517963879433-6ad2b056d712?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1550345332-09e3ac987658?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1506629905607-d52b4d0048a2?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1518593024-1e5e23de8195?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1596357395217-80de13130e92?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1485727749690-d091e8284ef3?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1594737625785-a6cbdabd333c?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1599552683573-9830ddc0e1d4?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1578762560042-46ad127c95ea?w=400&h=300&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1571019617509-0e97109ad9db?w=400&h=300&fit=crop&auto=format'
];


// Standard services structure for all trainers
const getRandomServices = () => {
  const personalPrices = ['1200', '1500', '1800', '2000'];
  const groupPrices = ['600', '800', '1000', '1200'];
  const onlinePrices = ['800', '1000', '1200', '1500'];
  
  return {
    personal: {
      enabled: Math.random() > 0.1, // 90% chance enabled
      price: getRandomElement(personalPrices)
    },
    group: {
      enabled: Math.random() > 0.3, // 70% chance enabled
      price: getRandomElement(groupPrices)
    },
    online: {
      enabled: Math.random() > 0.2, // 80% chance enabled
      price: getRandomElement(onlinePrices)
    }
  };
};

// Generate random data
const getRandomElement = (array) => array[Math.floor(Math.random() * array.length)];
const getRandomElements = (array, count) => {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

const generateUsers = () => {
  const users = [];
  
  for (let i = 0; i < 50; i++) {
    const firstName = getRandomElement(firstNames);
    const lastName = getRandomElement(lastNames);
    const location = getRandomElement(noidaLocations);
    
    const user = {
      clerkId: `clerk_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 9)}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`,
      firstName,
      lastName,
      phone: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      city: location.name,
      gender: getRandomElement(['male', 'female']),
      userType: 'trainer',
      dateOfBirth: new Date(1980 + Math.floor(Math.random() * 25), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      profileImageUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${firstName}${lastName}`,
      isActive: true,
      lastLogin: new Date()
    };
    
    users.push(user);
  }
  
  return users;
};

const generateTrainers = (users) => {
  return users.map((user, index) => {
    const location = noidaLocations[index % noidaLocations.length];
    const userSpecializations = getRandomElement(specializations);
    const userCertifications = getRandomElements(certifications, Math.floor(Math.random() * 3) + 1);
    const experienceYears = Math.floor(Math.random() * 15) + 1;
    const rating = (Math.random() * 2 + 3).toFixed(1); // 3.0 to 5.0
    const totalReviews = Math.floor(Math.random() * 200) + 10;
    const happyClients = Math.floor(Math.random() * 500) + 50;
    
    // Add small random offset to coordinates (within ~5km radius)
    const offsetLat = (Math.random() - 0.5) * 0.09; // ~5km offset
    const offsetLng = (Math.random() - 0.5) * 0.09;
    const coordinates = [
      location.coords[0] + offsetLng,
      location.coords[1] + offsetLat
    ];
    
    // Generate unique content for each trainer
    const bioTemplate = getRandomElement(bioTemplates);
    const specializationText = userSpecializations.join(' and ');
    const uniqueBio = bioTemplate
      .replace('{years}', experienceYears)
      .replace('{specialization}', specializationText);
    
    const heroDescription = `${experienceYears}+ years of experience helping clients achieve their fitness dreams. Specialized in ${specializationText}. Join ${happyClients}+ satisfied clients who have transformed their lives.`;
    
    const trainer = {
      _id: user._id, // Same ID as user (our new structure)
      userId: user._id,
      name: `${user.firstName} ${user.lastName}`,
      title: getRandomElement(titles),
      heroHeadlineLine1: getRandomElement(heroHeadlines1),
      heroHeadlineLine2: getRandomElement(heroHeadlines2),
      heroDescription: heroDescription,
      bio: uniqueBio,
      experience: `${experienceYears} years`,
      happyClients,
      city: location.name,
      specializations: userSpecializations,
      certifications: userCertifications,
      achievements: [
        `${experienceYears}+ Years Experience`,
        `${happyClients}+ Happy Clients`,
        `${userCertifications.length} Professional Certifications`
      ],
      phone: user.phone,
      email: user.email,
      website: `https://${user.firstName.toLowerCase()}fitness.com`,
      instagram: `@${user.firstName.toLowerCase()}_fitness`,
      availableTimes: ['6:00 AM - 10:00 AM', '6:00 PM - 10:00 PM'],
      sessionTypes: ['Individual', 'Group', 'Online'],
              services: getRandomServices(),
      availability: {
        monday: ['6:00-10:00', '18:00-22:00'],
        tuesday: ['6:00-10:00', '18:00-22:00'],
        wednesday: ['6:00-10:00', '18:00-22:00'],
        thursday: ['6:00-10:00', '18:00-22:00'],
        friday: ['6:00-10:00', '18:00-22:00'],
        saturday: ['7:00-12:00', '16:00-20:00'],
        sunday: ['8:00-12:00']
      },
      gymInfo: {
        name: `${user.firstName} Fitness Studio`,
        address: `${location.name}, Uttar Pradesh`,
        facilities: ['Modern Equipment', 'AC Environment', 'Parking Available', 'Changing Rooms']
      },
      portfolioStatus: getRandomElement(['approved', 'approved', 'approved', 'pending_review']), // Mostly approved
      portfolioUpdatedAt: new Date(),
      rating: parseFloat(rating),
      totalReviews: totalReviews,
      selectedFeedback: [],
      isActive: true,
      location: {
        type: 'Point',
        coordinates: coordinates
      },
      heroImage1: heroImages1[index % heroImages1.length],
      heroImage2: heroImages2[index % heroImages2.length],
      profileImage: user.profileImageUrl,
      listingImage: listingImages[index % listingImages.length]
    };
    
    return trainer;
  });
};

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting to seed Noida trainers...');
    
    // Clear existing data (optional - remove if you want to keep existing data)
    console.log('🗑️  Clearing existing trainer data...');
    await User.deleteMany({ city: { $regex: 'Noida', $options: 'i' } });
    await Trainer.deleteMany({});
    
    // Generate and save users
    console.log('👥 Generating users...');
    const users = generateUsers();
    const savedUsers = await User.insertMany(users);
    console.log(`✅ Created ${savedUsers.length} users`);
    
    // Generate and save trainers
    console.log('🏋️‍♂️ Generating trainers...');
    const trainers = generateTrainers(savedUsers);
    const savedTrainers = await Trainer.insertMany(trainers);
    console.log(`✅ Created ${savedTrainers.length} trainers`);
    
    // Summary
    console.log('\n📊 Summary:');
    console.log(`• Users created: ${savedUsers.length}`);
    console.log(`• Trainers created: ${savedTrainers.length}`);
    console.log(`• Location: Noida and surrounding areas`);
    console.log(`• Specializations: ${specializations.length} different types`);
    console.log(`• All trainers have same ID as their user (_id = userId)`);
    
    console.log('\n🎯 Sample Trainer Data:');
    const sampleTrainer = savedTrainers[0];
    console.log(`• Name: ${sampleTrainer.name}`);
    console.log(`• Title: ${sampleTrainer.title}`);
    console.log(`• Hero Line 1: ${sampleTrainer.heroHeadlineLine1}`);
    console.log(`• Hero Line 2: ${sampleTrainer.heroHeadlineLine2}`);
    console.log(`• Specializations: ${sampleTrainer.specializations.join(', ')}`);
    console.log(`• Bio Preview: ${sampleTrainer.bio.substring(0, 100)}...`);
    console.log(`• Location: ${sampleTrainer.city}`);
    console.log(`• Coordinates: [${sampleTrainer.location.coordinates.join(', ')}]`);
    console.log(`• Rating: ${sampleTrainer.rating}/5.0`);
    console.log(`• Hero Image 1: ${sampleTrainer.heroImage1.split('?')[0]}`);
    console.log(`• Hero Image 2: ${sampleTrainer.heroImage2.split('?')[0]}`);
    console.log(`• Listing Image: ${sampleTrainer.listingImage.split('?')[0]}`);
    console.log(`• Trainer ID: ${sampleTrainer._id}`);
    console.log(`• User ID: ${sampleTrainer.userId}`);
    console.log(`• IDs Match: ${sampleTrainer._id.toString() === sampleTrainer.userId.toString()}`);
    
    console.log('\n🚀 Seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📝 Database connection closed');
  }
};

// Run the script
const main = async () => {
  await connectDB();
  await seedDatabase();
};

main().catch(console.error); 