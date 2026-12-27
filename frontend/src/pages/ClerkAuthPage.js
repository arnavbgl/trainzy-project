import React from 'react';
import { SignIn } from '@clerk/clerk-react';

const ClerkAuthPage = () => {
  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Side - Branding */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-blue-600 to-purple-700 items-center justify-center p-8">
        <div className="text-center text-white">
          <h1 className="text-5xl font-bold mb-4">Trainzy</h1>
          <p className="text-xl opacity-90 mb-8">Find and book the best gym trainers</p>
          <div className="grid grid-cols-1 gap-4 text-left max-w-sm">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-white rounded-full mr-3"></div>
              <span>Professional certified trainers</span>
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-white rounded-full mr-3"></div>
              <span>Flexible scheduling</span>
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-white rounded-full mr-3"></div>
              <span>Secure payments</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Right Side - Clerk Sign In */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8 md:hidden">
            <h1 className="text-3xl font-bold text-gray-800">Trainzy</h1>
            <p className="text-gray-600 mt-2">Find and book the best gym trainers</p>
          </div>
          
          <SignIn 
            appearance={{
              elements: {
                rootBox: "mx-auto",
                card: "shadow-none border-0",
                headerTitle: "text-2xl font-bold text-gray-800",
                headerSubtitle: "text-gray-600",
                socialButtonsBlockButton: "border border-gray-300 hover:bg-gray-50",
                formButtonPrimary: "bg-blue-600 hover:bg-blue-700 text-white",
                footerActionLink: "text-blue-600 hover:text-blue-700"
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ClerkAuthPage;