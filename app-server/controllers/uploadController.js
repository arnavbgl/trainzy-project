import AWS from 'aws-sdk';
import multer from 'multer';

// Configure AWS
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-west-2',
});

const s3 = new AWS.S3();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Upload single image
export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { fieldName } = req.body;
    const file = req.file;

    // Get user ID from auth middleware
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required'
      });
    }

    // Create human-readable folder name from fieldName
    const createFolderName = (field) => {
      if (!field) return 'General';
      
      // Handle specific field names
      const fieldMappings = {
        'heroImage1': 'Hero Image 1',
        'heroImage2': 'Hero Image 2', 
        'profileImage': 'Profile Image',
        'listingImage': 'Listing Image'
      };
      
      if (fieldMappings[field]) {
        return fieldMappings[field];
      }
      
      // Convert camelCase to human readable (e.g., 'gymPhoto' -> 'Gym Photo')
      return field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
    };
    
    const folderName = createFolderName(fieldName);

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(7);
    const fileExtension = file.originalname.split('.').pop();
    const fileName = `${userId}/${folderName}/${timestamp}-${randomString}.${fileExtension}`;

    // S3 upload parameters (no ACL - bucket has ACLs disabled)
    const uploadParams = {
      Bucket: process.env.S3_BUCKET_NAME || 'trenzy-trainer-images',
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype
    };

    // Upload to S3
    const result = await s3.upload(uploadParams).promise();

    console.log(`S3 Upload Structure: ${uploadParams.Bucket}/${fileName}`);
    console.log(`User: ${userId}, Folder: ${folderName}, File: ${timestamp}-${randomString}.${fileExtension}`);

    res.json({
      success: true,
      url: result.Location,
      key: result.Key,
      message: 'Image uploaded successfully'
    });

  } catch (error) {
    console.error('Upload error:', error);
    
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum 5MB allowed.'
      });
    }

    if (error.message === 'Only image files are allowed!') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to upload image',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Delete image from S3
export const deleteImage = async (req, res) => {
  try {
    const { key } = req.body;

    if (!key) {
      return res.status(400).json({
        success: false,
        message: 'Image key is required'
      });
    }

    const deleteParams = {
      Bucket: process.env.S3_BUCKET_NAME || 'trenzy-trainer-images',
      Key: key
    };

    await s3.deleteObject(deleteParams).promise();

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });

  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete image',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Multer middleware
export const uploadMiddleware = upload.single('image');

// Get S3 signed URL for direct upload
export const getUploadUrl = async (req, res) => {
  try {
    const { fileType, fieldName } = req.query;

    if (!fileType) {
      return res.status(400).json({
        success: false,
        message: 'File type is required'
      });
    }

    // Validate file type
    if (!fileType.startsWith('image/')) {
      return res.status(400).json({
        success: false,
        message: 'Only image files are allowed'
      });
    }

    // Get user ID from auth middleware
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required'
      });
    }

    // Create human-readable folder name from fieldName
    const createFolderName = (field) => {
      if (!field) return 'General';
      
      // Handle specific field names
      const fieldMappings = {
        'heroImage1': 'Hero Image 1',
        'heroImage2': 'Hero Image 2', 
        'profileImage': 'Profile Image',
        'listingImage': 'Listing Image'
      };
      
      if (fieldMappings[field]) {
        return fieldMappings[field];
      }
      
      // Convert camelCase to human readable (e.g., 'gymPhoto' -> 'Gym Photo')
      return field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
    };
    
    const folderName = createFolderName(fieldName);
    
    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(7);
    const fileExtension = fileType.split('/')[1];
    const fileName = `${userId}/${folderName}/${timestamp}-${randomString}.${fileExtension}`;

    // S3 signed URL parameters (no ACL - bucket has ACLs disabled)
    const params = {
      Bucket: process.env.S3_BUCKET_NAME || 'trenzy-trainer-images',
      Key: fileName,
      Expires: 300, // 5 minutes
      ContentType: fileType
    };

    // Generate signed URL
    const uploadUrl = await s3.getSignedUrlPromise('putObject', params);
    const fileUrl = `https://${params.Bucket}.s3.${process.env.AWS_REGION || 'us-west-2'}.amazonaws.com/${fileName}`;

    console.log(`S3 Upload Structure: ${params.Bucket}/${fileName}`);
    console.log(`User: ${userId}, Folder: ${folderName}, File: ${timestamp}-${randomString}.${fileExtension}`);
    console.log('Signed URL params:', {
      bucket: params.Bucket,
      key: params.Key,
      contentType: params.ContentType,
      expires: params.Expires
    });

    res.json({
      success: true,
      uploadUrl,
      fileUrl,
      key: fileName,
      requiredHeaders: {
        'Content-Type': fileType
      },
      metadata: {
        userId: userId,
        fieldName: fieldName || 'general',
        uploadedAt: new Date().toISOString()
      },
      message: 'Signed URL generated successfully'
    });

  } catch (error) {
    console.error('Signed URL error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate signed URL',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Save user image URL (optional step 3)
export const saveUserImage = async (req, res) => {
  try {
    const { imageUrl, fieldName } = req.body;
    const userId = req.user?.id;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Image URL is required'
      });
    }

    // Here you would typically save the image URL to your database
    // For now, we'll just return success
    console.log(`Saving image for user ${userId}, field ${fieldName}: ${imageUrl}`);

    res.json({
      success: true,
      message: 'Image URL saved successfully',
      imageUrl,
      fieldName
    });

  } catch (error) {
    console.error('Save image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save image URL',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get upload status/info
// Configure S3 CORS and Public Access
export const configureCORS = async (req, res) => {
  try {
    const bucketName = process.env.S3_BUCKET_NAME || 'trenzy-trainer-images';
    
    // Configure CORS
    const corsConfig = {
      Bucket: bucketName,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedHeaders: ['Content-Type', 'Content-Length', 'Authorization'],
            AllowedMethods: ['GET', 'PUT', 'POST'],
            AllowedOrigins: [
              'http://localhost:3000',
              'https://trenzy.com',
              'https://www.trenzy.com'
            ],
            ExposeHeaders: ['ETag'],
            MaxAgeSeconds: 3000
          }
        ]
      }
    };

    await s3.putBucketCors(corsConfig).promise();

    // Configure bucket policy for public read access
    const bucketPolicy = {
      Version: "2012-10-17",
      Statement: [
        {
          Sid: "PublicReadGetObject",
          Effect: "Allow",
          Principal: "*",
          Action: "s3:GetObject",
          Resource: `arn:aws:s3:::${bucketName}/*`
        }
      ]
    };

    const policyParams = {
      Bucket: bucketName,
      Policy: JSON.stringify(bucketPolicy)
    };

    await s3.putBucketPolicy(policyParams).promise();

    res.json({
      success: true,
      message: 'CORS and public access policy configured successfully',
      corsRules: corsConfig.CORSConfiguration.CORSRules,
      bucketPolicy: bucketPolicy
    });

  } catch (error) {
    console.error('Configuration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to configure bucket',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Configuration failed'
    });
  }
};

export const getUploadInfo = async (req, res) => {
  try {
    const bucketName = process.env.S3_BUCKET_NAME || 'trenzy-trainer-images';
    
    // Check if S3 is properly configured
    const params = {
      Bucket: bucketName,
      MaxKeys: 1
    };

    await s3.listObjectsV2(params).promise();

    res.json({
      success: true,
      bucket: bucketName,
      region: process.env.AWS_REGION || 'us-west-2',
      maxFileSize: '5MB',
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      message: 'Upload service is ready'
    });

  } catch (error) {
    console.error('S3 Configuration error:', error);
    res.status(500).json({
      success: false,
      message: 'Upload service not configured properly',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Service unavailable'
    });
  }
};