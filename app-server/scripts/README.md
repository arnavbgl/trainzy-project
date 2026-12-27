# Backend Scripts

This directory contains utility scripts for managing the Trenzy backend.

## Available Scripts

### Seeding Scripts

#### `seedNoidaTrainers.js`
Seeds the database with sample trainer data for Noida region.
```bash
npm run seed:noida
```

#### `seedAdmins.js`
Seeds the database with admin users.
```bash
npm run seed:admins
```

### Service Fix Scripts

#### `fixTrainerServices.js`
**Comprehensive script** to fix trainer services structure. This script:
- Finds all trainers in the database
- Checks if their services structure is correct
- Preserves existing pricing and enabled flags where possible
- Updates to the standardized structure
- Provides detailed logging and verification

```bash
npm run fix:services
```

#### `quickFixServices.js`
**Quick fix script** to update all trainer services to the standard structure:
```javascript
{
  "personal": { "enabled": true, "price": "1500" },
  "group": { "enabled": false, "price": "800" },
  "online": { "enabled": true, "price": "1000" }
}
```

```bash
npm run fix:services-quick
```

## Standard Services Structure

All trainers should have services in this format:

```javascript
{
  "services": {
    "personal": {
      "enabled": true,
      "price": "1500"
    },
    "group": {
      "enabled": false,
      "price": "800"
    },
    "online": {
      "enabled": true,
      "price": "1000"
    }
  }
}
```

### Service Types:
- **personal**: 1-on-1 personal training sessions
- **group**: Small group training sessions
- **online**: Virtual/online training sessions

### Properties:
- **enabled**: Boolean indicating if the service is offered
- **price**: String representation of price per session in INR

## Running Scripts

All scripts require proper environment variables:
- `MONGODB_URI`: MongoDB connection string

Make sure to:
1. Have your `.env` file configured
2. Be in the `backend` directory
3. Run `npm install` if dependencies are missing

## Troubleshooting

If scripts fail:
1. Check MongoDB connection
2. Verify environment variables
3. Ensure database permissions
4. Check console output for specific errors 