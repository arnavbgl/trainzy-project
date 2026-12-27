import React, { useState } from 'react';

const TermsAndConditions = () => {
  const [activeSection, setActiveSection] = useState('payment');

  const sections = [
    {
      id: 'payment',
      title: 'Payment & Earnings',
      icon: '💰',
      content: [
        {
          title: 'KYC Verification Required',
          description: 'Complete KYC verification is mandatory to receive payments. Ensure all documents are submitted and approved.',
          important: true
        },
        {
          title: 'Minimum Session Requirement',
          description: 'You must complete at least 5 successful sessions before your first payout is processed.',
          important: true
        },
        {
          title: 'Platform Fee Structure',
          description: 'Personal Training Sessions: 5% of your session earnings will be deducted as platform fee. Online Training Sessions: 10% of your session earnings will be deducted as platform fee. This covers platform maintenance, support, marketing, and payment processing. Note: Clients pay no additional platform fees.',
          important: true
        },
        {
          title: 'Payment Schedule',
          description: 'Payments are processed weekly on Fridays for completed sessions from the previous week (Monday to Sunday).'
        },
        {
          title: 'Session Completion',
          description: 'Sessions are considered complete only when both trainer and client confirm attendance. Disputed sessions may delay payment.'
        },
        {
          title: 'Refund Policy',
          description: 'If a client requests a refund for a valid reason, the trainer fee may be withheld until the matter is resolved.'
        }
      ]
    },
    {
      id: 'conduct',
      title: 'Professional Conduct',
      icon: '🎯',
      content: [
        {
          title: 'Professional Behavior',
          description: 'Maintain professional conduct at all times. Be respectful, punctual, and focused during sessions.',
          important: true
        },
        {
          title: 'Client Safety',
          description: 'Prioritize client safety above all. Ensure proper warm-up, technique guidance, and immediate attention to any discomfort.',
          important: true
        },
        {
          title: 'Dress Code',
          description: 'Wear appropriate fitness attire that represents Trainzy professionally. Avoid revealing or inappropriate clothing.'
        },
        {
          title: 'Communication',
          description: 'All client communication should be through the Trainzy platform. Maintain professional boundaries.'
        },
        {
          title: 'Session Preparation',
          description: 'Arrive 5-10 minutes early, bring necessary equipment, and have a planned workout routine.'
        },
        {
          title: 'No Solicitation',
          description: 'Do not solicit clients for outside training or promote competing services during or after sessions.'
        }
      ]
    },
    {
      id: 'platform',
      title: 'Platform Usage',
      icon: '📱',
      content: [
        {
          title: 'Account Responsibility',
          description: 'You are responsible for maintaining the security of your account. Do not share login credentials.',
          important: true
        },
        {
          title: 'Profile Accuracy',
          description: 'Ensure all profile information, certifications, and experience details are accurate and up-to-date.',
          important: true
        },
        {
          title: 'Availability Updates',
          description: 'Keep your availability calendar updated to prevent booking conflicts and client disappointment.'
        },
        {
          title: 'Response Time',
          description: 'Respond to client messages and booking requests within 24 hours to maintain good service ratings.'
        },
        {
          title: 'Rating System',
          description: 'Your performance is evaluated through client ratings. Maintain high standards to remain on the platform.'
        },
        {
          title: 'Platform Updates',
          description: 'Stay informed about platform updates, new features, and policy changes through notifications and emails.'
        }
      ]
    },
    {
      id: 'liability',
      title: 'Liability & Insurance',
      icon: '🛡️',
      content: [
        {
          title: 'Professional Liability',
          description: 'Trainers are responsible for their professional conduct and any injuries resulting from improper guidance.',
          important: true
        },
        {
          title: 'Insurance Coverage',
          description: 'It is recommended to have professional liability insurance. Trainzy does not provide coverage for trainer activities.',
          important: true
        },
        {
          title: 'Health Screening',
          description: 'Always inquire about client health conditions, injuries, and limitations before starting any workout program.'
        },
        {
          title: 'Medical Advice',
          description: 'Do not provide medical advice. Refer clients to healthcare professionals for medical concerns.'
        },
        {
          title: 'Equipment Safety',
          description: 'Ensure all equipment is safe and properly maintained. Report any equipment issues immediately.'
        },
        {
          title: 'Incident Reporting',
          description: 'Report any accidents or incidents immediately to Trainzy support team for proper documentation.'
        }
      ]
    },
    {
      id: 'compliance',
      title: 'Legal Compliance',
      icon: '⚖️',
      content: [
        {
          title: 'Certification Requirements',
          description: 'Maintain valid fitness certifications and provide updates when renewals are completed.',
          important: true
        },
        {
          title: 'Tax Obligations',
          description: 'You are responsible for reporting earnings and paying applicable taxes as per Indian tax laws.',
          important: true
        },
        {
          title: 'Data Privacy',
          description: 'Respect client privacy. Do not share personal information or session details with third parties.'
        },
        {
          title: 'Intellectual Property',
          description: 'Respect copyrighted workout programs, music, and content. Use only licensed or original material.'
        },
        {
          title: 'Legal Disputes',
          description: 'Any legal disputes will be resolved through arbitration in accordance with Indian laws.'
        },
        {
          title: 'Termination Policy',
          description: 'Trainzy reserves the right to terminate accounts for violations of terms, poor performance, or inappropriate conduct.'
        }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Terms & Conditions</h1>
        <p className="text-gray-600">
          Please read and understand our terms and conditions for trainers. These guidelines ensure a professional and safe environment for all users.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Sections</h3>
            <nav className="space-y-2">
              {sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-all ${
                    activeSection === section.id
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span className="text-lg">{section.icon}</span>
                  <span className="font-medium text-sm">{section.title}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {sections
              .filter(section => section.id === activeSection)
              .map(section => (
                <div key={section.id}>
                  <div className="flex items-center space-x-3 mb-6">
                    <span className="text-2xl">{section.icon}</span>
                    <h2 className="text-xl font-bold text-gray-900">{section.title}</h2>
                  </div>

                  <div className="space-y-6">
                    {section.content.map((item, index) => (
                      <div 
                        key={index}
                        className={`p-4 rounded-lg border-l-4 ${
                          item.important 
                            ? 'bg-red-50 border-red-400 border border-red-200' 
                            : 'bg-gray-50 border-gray-300 border border-gray-200'
                        }`}
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`mt-1 ${item.important ? 'text-red-500' : 'text-blue-500'}`}>
                            {item.important ? '⚠️' : 'ℹ️'}
                          </div>
                          <div className="flex-1">
                            <h3 className={`font-semibold mb-2 ${
                              item.important ? 'text-red-900' : 'text-gray-900'
                            }`}>
                              {item.title}
                              {item.important && (
                                <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                                  IMPORTANT
                                </span>
                              )}
                            </h3>
                            <p className={`text-sm leading-relaxed ${
                              item.important ? 'text-red-800' : 'text-gray-700'
                            }`}>
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Additional Info for Payment Section */}
                  {section.id === 'payment' && (
                    <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-xl">
                      <div className="flex items-center space-x-3 mb-4">
                        <span className="text-2xl">📊</span>
                        <h3 className="text-lg font-semibold text-gray-900">Current Fee Structure</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-orange-600">5%</div>
                          <div className="text-sm text-gray-600">Platform Fee</div>
                          <div className="text-xs text-gray-500 mt-1">From trainer Session Fee</div>
                        </div>
                        <div className="text-center p-4 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-green-600">₹0</div>
                          <div className="text-sm text-gray-600">Client Fee</div>
                          <div className="text-xs text-gray-500 mt-1">No extra charges</div>
                        </div>
                        <div className="text-center p-4 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-blue-600">5</div>
                          <div className="text-sm text-gray-600">Min Sessions</div>
                          <div className="text-xs text-gray-500 mt-1">Before first payout</div>
                        </div>
                        <div className="text-center p-4 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-purple-600">7</div>
                          <div className="text-sm text-gray-600">Days</div>
                          <div className="text-xs text-gray-500 mt-1">Payment processing</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Contact Support */}
                  <div className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">📞</span>
                      <div>
                        <h4 className="font-semibold text-gray-900">Need Help?</h4>
                        <p className="text-sm text-gray-600">
                          If you have questions about these terms, contact our support team at{' '}
                          <a href="mailto:support@trainzy.com" className="text-blue-600 hover:text-blue-700">
                            support@trainzy.com
                          </a>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Agreement Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-3 mb-4">
          <span className="text-2xl">✅</span>
          <h3 className="text-lg font-semibold text-gray-900">Agreement Acknowledgment</h3>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800 mb-3">
            By using the Trainzy platform as a trainer, you acknowledge that you have read, understood, 
            and agree to comply with all the terms and conditions outlined above.
          </p>
          <p className="text-xs text-blue-700">
            <strong>Last Updated:</strong> August 2025 | <strong>Version:</strong> 1.0
          </p>
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditions;
