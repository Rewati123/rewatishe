import Link from "next/link";

export default function ProhibitedItemsPage() {
  const prohibitedItems = [
    {
      id: 1,
      title: "Butcheries",
      description: "Includes but is not limited to dry or wet meat of any animal/bird/insects, etc."
    },
    {
      id: 2,
      title: "Counterfeit/Unlicensed Merchandise",
      description: "Includes but is not limited to any brand duplicates and unauthorized retail of brands."
    },
    {
      id: 3,
      title: "Cryptocurrency & Currency",
      description: "Includes but is not limited to selling of cryptocurrency (e.g., Bitcoin), coins, stamps, postage meters, paper money, etc."
    },
    {
      id: 4,
      title: "Explosive Material",
      description: "Includes but is not limited to firecrackers, gunpowder, and other chemically designated explosive materials."
    },
    {
      id: 5,
      title: "GMO (Genetically Modified Organisms)",
      description: "Includes GMO organisms, seeds, bio live cultures, bio materials, etc."
    },
    {
      id: 6,
      title: "Hazardous Chemicals & Acids",
      description: "Includes but is not limited to hazardous and dangerous items such as acids of any kind and other harmful chemicals."
    },
    {
      id: 7,
      title: "Liquors & Intoxicants",
      description: "Includes but is not limited to products such as rum, whiskey, vodka, wine, alcoholic drinks/beverages, and surrogate products."
    },
    {
      id: 8,
      title: "Lock Breaking Devices",
      description: "Includes but is not limited to devices for lock picking, jamming, etc."
    },
    {
      id: 9,
      title: "Lotteries",
      description: "Includes but is not limited to selling of lotteries, gambling materials, tickets with a series of numbers used to make money, etc."
    },
    {
      id: 10,
      title: "Pornography/Adult Toys",
      description: "Includes but is not limited to pornographic material, adult games, videos, images, words, nudity, adult toys, offensive and inappropriate content, inducements & messages, escort & dating services, etc."
    },
    {
      id: 11,
      title: "Prescription Drugs, Banned Drugs, Psychotropic Substances, and Drug Paraphernalia",
      description: "Includes but is not limited to substances such as cocaine, marijuana, weed, hash, CBD oil, prescription drugs, etc."
    },
    {
      id: 12,
      title: "Spying Services/Cameras/Devices",
      description: "Includes but is not limited to hidden spy cameras and any other devices or services infringing upon personal privacy."
    },
    {
      id: 13,
      title: "Tobacco, Cigarettes & E-Cigarettes",
      description: "Includes but is not limited to tobacco-based products, cigarettes, e-cigarettes, and any other nicotine-based products not approved for smoking cessation by the relevant authority."
    },
    {
      id: 14,
      title: "Unauthorized Copies/Prints/Content/Software",
      description: "Includes but is not limited to unauthorized/unlicensed copies of products such as books, paintings, sculptures, artworks, music, photos, broadcasts, celebrity images, videos, films, scripts, software, and other copyrighted content."
    },
    {
      id: 15,
      title: "E-Waste & Scrap",
      description: "Includes but is not limited to selling of electronic waste, scrap materials, medical waste, chemical waste, bio waste, etc."
    }
  ];

  const categories = [
    "All Items",
    "Dangerous Goods",
    "Illegal Substances",
    "Counterfeit Items",
    "Restricted Items"
  ];

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header Section - Enhanced */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex justify-center mb-3 sm:mb-4">
              <div className="bg-red-100 p-3 sm:p-4 rounded-full animate-pulse">
                <svg 
                  className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-red-600" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" 
                  />
                </svg>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-2 sm:mb-3 lg:mb-4">
              🚫 Prohibited Items List
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed px-2">
              To maintain a safe and legal marketplace, the following items are strictly prohibited 
              from being sold or advertised on our platform. Violations may result in immediate account suspension.
            </p>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto py-6 sm:py-8 lg:py-12 px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 lg:space-y-10">
        
        {/* Category Filter - Optional Enhancement */}
        <div className="flex flex-wrap gap-2 justify-center">
          {categories.map((category, index) => (
            <button
              key={index}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-full transition-all duration-200 ${
                index === 0 
                  ? 'bg-red-600 text-white shadow-md' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Important Notice - Enhanced */}
        <div className="bg-red-50 border-l-4 border-red-400 p-4 sm:p-6 rounded-r-lg shadow-md">
          <div className="flex flex-col sm:flex-row items-start gap-3">
            <div className="flex-shrink-0">
              <div className="bg-red-100 p-2 rounded-full">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-base sm:text-lg font-bold text-red-800 mb-2">
                ⚠️ Important Notice
              </h3>
              <p className="text-sm sm:text-base text-red-700 leading-relaxed">
                Violation of these guidelines may result in immediate account suspension, 
                listing removal, and potential legal action. All listings are monitored for compliance 
                using automated systems and manual review.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  Account Suspension
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  Listing Removal
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  Legal Action
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section - New */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: "Total Prohibited Items", value: "15", icon: "🚫", color: "red" },
            { label: "Categories", value: "5", icon: "📋", color: "blue" },
            { label: "Last Updated", value: "2025", icon: "📅", color: "green" },
            { label: "Active Monitors", value: "24/7", icon: "👮", color: "purple" }
          ].map((stat, index) => (
            <div key={index} className={`bg-${stat.color}-50 p-3 sm:p-4 rounded-lg text-center border border-${stat.color}-100`}>
              <div className="text-xl sm:text-2xl mb-1">{stat.icon}</div>
              <div className="font-bold text-sm sm:text-base text-gray-900">{stat.value}</div>
              <div className="text-xs text-gray-600">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Prohibited Items Grid - Enhanced */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {prohibitedItems.map((item) => (
            <div 
              key={item.id} 
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 lg:p-6 hover:shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-red-200 group"
            >
              <div className="flex items-start space-x-3 sm:space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-red-100 to-red-50 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-red-600 font-bold text-sm sm:text-base">
                      #{item.id}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 mb-2 sm:mb-3 leading-tight group-hover:text-red-700 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    {item.description}
                  </p>
                  
                  {/* Tags for each item - New */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                      Prohibited
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                      Strictly Banned
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Information Section - Enhanced */}
        <div className="mt-8 sm:mt-12 bg-white rounded-xl shadow-lg border border-gray-200 p-5 sm:p-6 lg:p-8">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-4 sm:mb-6">
            📋 Additional Guidelines & Compliance
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            <div className="space-y-3 p-4 bg-blue-50 rounded-lg">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                Reporting Violations
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                If you encounter any listings that violate these guidelines, please report them immediately 
                using our reporting system. We take all reports seriously and investigate promptly within 24-48 hours.
              </p>
              <Link 
                href="/report" 
                className="text-sm text-blue-600 font-medium hover:text-blue-800 mt-2 inline-flex items-center"
              >
                Learn more about reporting
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            <div className="space-y-3 p-4 bg-green-50 rounded-lg">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                Legal Compliance
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                This list is based on applicable laws and regulations. Items may be added or modified 
                based on changes in legislation or platform policies. Sellers are responsible for 
                ensuring their products comply with all local, national, and international laws.
              </p>
            </div>

            <div className="space-y-3 p-4 bg-purple-50 rounded-lg">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                Questions or Clarifications
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                If you have questions about whether a specific item is prohibited or need clarification 
                on any of these guidelines, please contact our support team before listing your product.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ Section - New */}
        <div className="bg-gray-50 rounded-xl p-5 sm:p-6 lg:p-8 border border-gray-200">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
            ❓ Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                q: "What happens if I list a prohibited item?",
                a: "Your listing will be immediately removed, and your account may be suspended or permanently banned."
              },
              {
                q: "How are prohibited items monitored?",
                a: "We use AI-powered automated systems combined with manual review to detect prohibited items."
              },
              {
                q: "Can I appeal if my item was wrongly flagged?",
                a: "Yes, you can submit an appeal through our support system with proper documentation."
              },
              {
                q: "How often is this list updated?",
                a: "The prohibited items list is reviewed quarterly and updated based on legal requirements."
              }
            ].map((faq, index) => (
              <div key={index} className="bg-white p-4 rounded-lg border border-gray-100">
                <h3 className="font-semibold text-gray-900 mb-2">{faq.q}</h3>
                <p className="text-sm text-gray-600">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact Section - Enhanced */}
        <div className="mt-6 sm:mt-8 text-center">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 sm:p-8 border border-blue-100">
            <div className="max-w-2xl mx-auto">
              <h3 className="text-xl sm:text-2xl font-bold text-blue-900 mb-3">
                🤝 Need Help or Clarification?
              </h3>
              <p className="text-sm sm:text-base text-blue-700 mb-6 leading-relaxed">
                Our support team is available 24/7 to help you with any questions about prohibited items, 
                listing guidelines, or compliance issues. Don't hesitate to reach out before listing your products.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                <Link 
                  href="mailto:info@sheconomy.in" 
                  className="inline-flex items-center justify-center px-5 sm:px-6 py-3 sm:py-4 border border-transparent text-sm sm:text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-all duration-200 transform hover:scale-105 shadow-md"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Email Support
                </Link>
                
                <Link 
                  href="/support" 
                  className="inline-flex items-center justify-center px-5 sm:px-6 py-3 sm:py-4 border-2 border-blue-600 text-sm sm:text-base font-medium rounded-lg text-blue-600 bg-white hover:bg-blue-50 transition-all duration-200 transform hover:scale-105"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Help Center
                </Link>

                <Link 
                  href="/live-chat" 
                  className="inline-flex items-center justify-center px-5 sm:px-6 py-3 sm:py-4 border border-transparent text-sm sm:text-base font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 transition-all duration-200 transform hover:scale-105 shadow-md"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Live Chat
                </Link>
              </div>

              <p className="text-xs text-gray-500 mt-4">
                Average response time: &lt; 2 hours | Available 24/7
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center py-6 sm:py-8 border-t border-gray-200">
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500">
            <span>© 2025 Sheconomy</span>
            <span>•</span>
            <Link href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>
            <span>•</span>
            <Link href="/terms" className="text-blue-600 hover:underline">Terms of Service</Link>
            <span>•</span>
            <Link href="/guidelines" className="text-blue-600 hover:underline">Community Guidelines</Link>
          </div>
          <p className="text-xs text-gray-400 mt-4">
            Last updated: October 2025 | Version 2.0
          </p>
        </div>
      </div>
    </main>
  );
}