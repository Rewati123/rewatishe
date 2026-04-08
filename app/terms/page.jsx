export default function TermsPage() {
  return (
    <main className="max-w-4xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
      <div className="prose prose-lg max-w-none">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">Terms of Service</h1>
        
        <p className="text-sm text-gray-500 mb-8">Last updated: January 1, 2025</p>
        
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-8">
          <p className="text-blue-800">
            <strong>Note:</strong> This is a placeholder terms of service. Please replace with your actual terms of service content.
          </p>
        </div>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Acceptance of Terms</h2>
          <p className="text-gray-700 leading-relaxed">
            By accessing and using SHEconomy, you accept and agree to be bound by the terms and provision of this agreement.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Use License</h2>
          <p className="text-gray-700 leading-relaxed mb-4">
            Permission is granted to temporarily access SHEconomy for personal, non-commercial transitory viewing only.
          </p>
          <p className="text-gray-700 leading-relaxed">This license shall automatically terminate if you violate any of these restrictions.</p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">User Accounts</h2>
          <p className="text-gray-700 leading-relaxed">
            When you create an account with us, you must provide information that is accurate, complete, and current at all times.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Prohibited Uses</h2>
          <p className="text-gray-700 leading-relaxed mb-4">
            You may not use our service:
          </p>
          <ul className="list-disc list-inside text-gray-700 space-y-2">
            <li>For any unlawful purpose or to solicit others to perform unlawful acts</li>
            <li>To violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances</li>
            <li>To infringe upon or violate our intellectual property rights or the intellectual property rights of others</li>
            <li>To harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Seller Terms</h2>
          <p className="text-gray-700 leading-relaxed">
            Additional terms apply to sellers on our platform, including but not limited to product listing guidelines, payment processing, and customer service requirements.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Contact Information</h2>
          <p className="text-gray-700 leading-relaxed">
            If you have any questions about these Terms of Service, please contact us at{" "}
            <a href="mailto:legal@sheconomy.com" className="text-brand-600 hover:text-brand-700">
              legal@sheconomy.com
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
