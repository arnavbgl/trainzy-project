// Get payment configuration
export const getPaymentConfig = async (req, res) => {
  try {
    const platformFeePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT) || 0; // Default 0%
    const gstPercent = parseFloat(process.env.GST_PERCENT) || 18; // Default 18%

    res.json({
      success: true,
      data: {
        platformFeePercent,
        gstPercent
      }
    });
  } catch (error) {
    console.error('Get payment config error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment configuration'
    });
  }
};
