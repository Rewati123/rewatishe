"use client";

import { AlertTriangle, CheckCircle, Clock, Shield, UserX, Store, MessageSquare, Mail, Phone, HelpCircle, Trash2, FileText, Settings, Eye, EyeOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function AccountDeletionGuidePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 sm:p-3 bg-red-100 rounded-full">
                <UserX className="w-6 h-6 sm:w-8 sm:h-8 text-red-600" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Account Deletion Guide</h1>
                <p className="text-sm sm:text-base text-gray-600">Complete step-by-step instructions to delete your Sheconomy account</p>
              </div>
            </div>
            <Badge variant="outline" className="sm:ml-auto px-3 py-1 text-sm w-fit">
              <Clock className="w-3 h-3 mr-1" /> Last Updated: Oct 2025
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12 space-y-6 sm:space-y-8 lg:space-y-10">
        
        {/* Important Notice - Enhanced */}
        <Card className="border-red-200 shadow-md overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-red-600 text-white px-4 sm:px-6 py-3">
              <h2 className="font-semibold text-base sm:text-lg flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2" />
                ⚠️ Important: Read Before Proceeding
              </h2>
            </div>
            <div className="p-4 sm:p-6 bg-red-50">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {[
                  "Account deletion is permanent and cannot be undone after 48 hours",
                  "You must delete any active shops before deleting your profile",
                  "Some data may be retained for legal compliance purposes",
                  "You have 48 hours to cancel the deletion process"
                ].map((item, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                    <span className="text-sm sm:text-base text-red-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Prerequisites - Enhanced */}
        <Card className="shadow-md">
          <CardHeader className="border-b bg-gray-50/50 px-4 sm:px-6 py-4">
            <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              <span>Before You Start - Prerequisites</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="p-4 sm:p-5 border-2 border-orange-100 rounded-xl bg-orange-50/30">
                <h3 className="font-semibold mb-3 flex items-center text-base sm:text-lg">
                  <Store className="w-5 h-5 mr-2 text-orange-600" />
                  Check Your Shops
                </h3>
                <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
                  If you have any active shops, you must delete them first before deleting your profile. 
                  The system will automatically check for active shops during the deletion process.
                </p>
                <Badge className="mt-3 bg-orange-100 text-orange-800 hover:bg-orange-200">
                  Required Step
                </Badge>
              </div>
              <div className="p-4 sm:p-5 border-2 border-green-100 rounded-xl bg-green-50/30">
                <h3 className="font-semibold mb-3 flex items-center text-base sm:text-lg">
                  <FileText className="w-5 h-5 mr-2 text-green-600" />
                  Download Your Data
                </h3>
                <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
                  Consider downloading your profile data, saved posts, messages, and any important information 
                  before proceeding with account deletion.
                </p>
                <Badge className="mt-3 bg-green-100 text-green-800 hover:bg-green-200">
                  Recommended
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step-by-Step Instructions - Enhanced */}
        <Card className="shadow-md">
          <CardHeader className="border-b bg-gray-50/50 px-4 sm:px-6 py-4">
            <CardTitle className="text-lg sm:text-xl flex items-center">
              <Trash2 className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-red-600" />
              Complete Step-by-Step Guide
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <div className="space-y-6 sm:space-y-8">
              {/* Steps with improved layout */}
              {[
                {
                  number: 1,
                  title: "Log in to Your Account",
                  description: "Sign in to your Sheconomy account using your registered email and password.",
                  tip: "Make sure you remember your login credentials as you'll need to verify your identity during the deletion process.",
                  color: "blue",
                  details: ["Access your account credentials", "Ensure you have access to your email"]
                },
                {
                  number: 2,
                  title: "Navigate to Your Profile",
                  description: "Go to your profile page by clicking on your avatar or profile menu in the top navigation.",
                  tip: "You can access your profile from any page on the platform.",
                  color: "blue",
                  details: [
                    "Click your profile picture in the top navigation",
                    "Go to the Community section and view your profile",
                    "Use the profile menu dropdown"
                  ]
                },
                {
                  number: 3,
                  title: "Check and Delete Your Shops",
                  description: "If you have any active shops, you must delete them first before proceeding.",
                  tip: "The system will automatically check for shops when you try to delete your profile. If shops are found, you'll be guided through the shop deletion process first.",
                  color: "orange",
                  warning: true
                },
                {
                  number: 4,
                  title: "Access the Resources Menu",
                  description: "On your profile page, look for the 'Resources' button or menu.",
                  tip: "The Resources menu contains several important options including the delete profile feature.",
                  color: "green",
                  details: [
                    "Send profile in a message",
                    "Save to PDF",
                    "Saved items",
                    "Activity",
                    "About this profile",
                    <span key="delete" className="text-red-600 font-semibold">• Delete profile ← Click here</span>
                  ]
                },
                {
                  number: 5,
                  title: "Click 'Delete Profile'",
                  description: "Click on the red '🗑️ Delete profile' button in the Resources menu.",
                  tip: "This button is clearly marked with a red color and trash icon to prevent accidental clicks.",
                  color: "red"
                },
                {
                  number: 6,
                  title: "Complete Verification Process",
                  description: "You'll be guided through a 4-step verification process to confirm your identity.",
                  tip: "All verification steps must be completed accurately for the deletion request to be processed.",
                  color: "purple",
                  verification: true
                },
                {
                  number: 7,
                  title: "Deletion Scheduled",
                  description: "Your account will be scheduled for deletion and reviewed within 24-48 hours.",
                  tip: "You have a 48-hour grace period to cancel the deletion from your account settings.",
                  color: "green",
                  success: true
                }
              ].map((step, index) => (
                <div key={index} className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 group">
                  <div className="flex-shrink-0">
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 bg-${step.color}-100 text-${step.color}-700 rounded-full flex items-center justify-center font-bold text-base sm:text-lg shadow-md group-hover:scale-110 transition-transform`}>
                      {step.number}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-base sm:text-lg mb-2">{step.title}</h3>
                    <p className="text-sm sm:text-base text-gray-600 mb-3 leading-relaxed">{step.description}</p>
                    
                    {/* Tips section */}
                    <div className={`bg-${step.color}-50 p-3 sm:p-4 rounded-lg border-l-4 border-${step.color}-400 mb-3`}>
                      <p className="text-xs sm:text-sm text-gray-700 font-medium">
                        <span className="font-bold">💡 Tip:</span> {step.tip}
                      </p>
                    </div>

                    {/* Additional details */}
                    {step.details && (
                      <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
                        <p className="text-xs sm:text-sm font-medium text-gray-700 mb-2">You can access it by:</p>
                        <ul className="text-xs sm:text-sm text-gray-600 space-y-1.5">
                          {step.details.map((detail, idx) => (
                            <li key={idx} className="flex items-start">
                              <span className="mr-2">•</span>
                              <span>{detail}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Warning for step 3 */}
                    {step.warning && (
                      <div className="bg-orange-50 p-3 sm:p-4 rounded-lg border border-orange-200">
                        <p className="text-xs sm:text-sm text-orange-800 font-semibold mb-2">
                          ⚠️ Important Shop Deletion Information:
                        </p>
                        <p className="text-xs sm:text-sm text-orange-700">
                          If you have active shops, you'll need to delete them first. The system will guide you through:
                        </p>
                        <ul className="text-xs sm:text-sm text-orange-700 mt-2 space-y-1 list-disc ml-4">
                          <li>Closing all active orders</li>
                          <li>Processing pending payments</li>
                          <li>Removing shop listings</li>
                          <li>Final shop deletion confirmation</li>
                        </ul>
                      </div>
                    )}

                    {/* Verification steps for step 6 */}
                    {step.verification && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                        {[
                          "Verify your full name",
                          "Verify your email address",
                          "Type 'DELETE MY PROFILE'",
                          "Accept terms & conditions"
                        ].map((item, idx) => (
                          <div key={idx} className="bg-white p-2 sm:p-3 rounded-lg border border-purple-200 flex items-center space-x-2">
                            <CheckCircle className="w-4 h-4 text-purple-600 flex-shrink-0" />
                            <span className="text-xs sm:text-sm">{item}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Success message for step 7 */}
                    {step.success && (
                      <div className="bg-green-50 p-3 sm:p-4 rounded-lg border border-green-200">
                        <div className="flex items-center space-x-2 mb-2">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <p className="text-xs sm:text-sm text-green-800 font-semibold">Grace Period Active</p>
                        </div>
                        <p className="text-xs sm:text-sm text-green-700">
                          You have 48 hours to cancel the deletion from your account settings if you change your mind.
                          Look for the "Cancel Deletion" option in your profile settings.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* What Happens Next - Enhanced */}
        <Card className="shadow-md">
          <CardHeader className="border-b bg-gray-50/50 px-4 sm:px-6 py-4">
            <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" />
              <span>What Happens After Deletion Request</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {[
                {
                  icon: Clock,
                  color: "yellow",
                  title: "0-48 Hours",
                  description: "Grace period - you can cancel deletion from settings",
                  details: "Account remains accessible"
                },
                {
                  icon: Shield,
                  color: "blue",
                  title: "24-48 Hours",
                  description: "Account reviewed and permanently deleted",
                  details: "Final review by support team"
                },
                {
                  icon: CheckCircle,
                  color: "red",
                  title: "After 48 Hours",
                  description: "Account permanently deleted - no recovery",
                  details: "All data removed"
                }
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className={`text-center p-4 sm:p-5 border-2 border-${item.color}-100 rounded-xl bg-${item.color}-50/30 hover:shadow-md transition-shadow`}>
                    <div className={`w-12 h-12 sm:w-14 sm:h-14 bg-${item.color}-100 text-${item.color}-700 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4`}>
                      <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                    <h3 className="font-bold text-base sm:text-lg mb-2">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 mb-2">{item.description}</p>
                    <p className="text-xs text-gray-500">{item.details}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Data Retention - Enhanced */}
        <Card className="shadow-md">
          <CardHeader className="border-b bg-gray-50/50 px-4 sm:px-6 py-4">
            <CardTitle className="text-lg sm:text-xl">Data Retention Information</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-yellow-50 p-4 sm:p-5 rounded-xl border-2 border-yellow-200">
                <h3 className="font-semibold text-base sm:text-lg text-yellow-800 mb-3 flex items-center">
                  <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                  What Gets Deleted
                </h3>
                <ul className="text-xs sm:text-sm text-yellow-700 space-y-2">
                  {[
                    "Profile information and personal data",
                    "Posts, comments, and community activity",
                    "Saved items and collections",
                    "Shop data (if any)",
                    "Account settings and preferences",
                    "Messages and conversations"
                  ].map((item, index) => (
                    <li key={index} className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-blue-50 p-4 sm:p-5 rounded-xl border-2 border-blue-200">
                <h3 className="font-semibold text-base sm:text-lg text-blue-800 mb-3 flex items-center">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                  What May Be Retained
                </h3>
                <ul className="text-xs sm:text-sm text-blue-700 space-y-2">
                  {[
                    "Transaction records (for legal compliance - up to 7 years)",
                    "System logs and security data (anonymized)",
                    "Content in legal proceedings or investigations",
                    "Data required by law or regulation",
                    "Backup data (temporary)"
                  ].map((item, index) => (
                    <li key={index} className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Need Help - Enhanced */}
        <Card className="shadow-md border-blue-200">
          <CardHeader className="border-b bg-blue-50/50 px-4 sm:px-6 py-4">
            <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
              <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              <span>Need Help? We're Here for You</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
              If you're having trouble deleting your account or have questions about the process, our support team is ready to assist you.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {[
                { icon: Mail, color: "blue", title: "Email Support", value: "info@sheconomy.in", response: "24-48 hrs response" },
                { icon: MessageSquare, color: "green", title: "Live Chat", value: "Available 9 AM - 6 PM IST", response: "Instant response" },
                { icon: Phone, color: "purple", title: "Phone Support", value: "+91 XXXXXXXXXX", response: "By appointment" },
                { icon: HelpCircle, color: "orange", title: "FAQ", value: "Common questions", response: "Self-service" }
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className={`flex items-start space-x-3 p-3 sm:p-4 border-2 border-${item.color}-100 rounded-xl hover:shadow-md transition-shadow`}>
                    <div className={`p-2 bg-${item.color}-100 rounded-lg`}>
                      <Icon className={`w-4 h-4 sm:w-5 sm:h-5 text-${item.color}-600`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm sm:text-base">{item.title}</p>
                      <p className="text-xs sm:text-sm text-gray-600 break-all">{item.value}</p>
                      <p className="text-xs text-gray-500 mt-1">{item.response}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 text-center">
              <Link 
                href="/support" 
                className="inline-flex items-center justify-center px-6 sm:px-8 py-2.5 sm:py-3 bg-blue-600 text-white text-sm sm:text-base rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg w-full sm:w-auto"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Visit Support Center
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Alternative Options - Enhanced */}
        <Card className="bg-gradient-to-br from-gray-50 to-white border-gray-200 shadow-md">
          <CardHeader className="border-b bg-gray-100/50 px-4 sm:px-6 py-4">
            <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
              <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700" />
              <span>Consider These Alternatives First</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <p className="text-sm sm:text-base text-gray-600 mb-4">
              Before permanently deleting your account, consider these alternatives:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: EyeOff, title: "Temporary Deactivation", desc: "Hide your profile without losing any data. Reactivate anytime by logging back in." },
                { icon: Eye, title: "Adjust Privacy Settings", desc: "Control who can see your information and posts without deleting your account." },
                { icon: FileText, title: "Delete Specific Data", desc: "Remove only certain posts, comments, or information while keeping your account." }
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className="p-4 border-2 border-gray-200 rounded-xl hover:border-green-200 transition-all group">
                    <div className="w-10 h-10 bg-green-100 text-green-600 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-sm sm:text-base mb-2">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-gray-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center py-6 sm:py-8 border-t border-gray-200">
          <div className="flex flex-wrap justify-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-500">
            <span>Last updated: October 2025</span>
            <span>•</span>
            <Link href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>
            <span>•</span>
            <Link href="/terms" className="text-blue-600 hover:underline">Terms of Service</Link>
            <span>•</span>
            <Link href="/contact" className="text-blue-600 hover:underline">Contact Us</Link>
          </div>
          <p className="text-xs text-gray-400 mt-4">
            © 2025 Sheconomy. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}