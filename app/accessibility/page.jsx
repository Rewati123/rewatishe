export default function AccessibilityPage() {
  return (
    <main className="max-w-4xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
      <div className="prose prose-lg max-w-none">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">Accessibility Statement</h1>
        
        <p className="text-sm text-gray-500 mb-8">Last updated: January 1, 2025</p>
        
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-8">
          <p className="text-blue-800">
            <strong>Note:</strong> This is a placeholder accessibility statement. Please replace with your actual accessibility information.
          </p>
        </div>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Our Commitment</h2>
          <p className="text-gray-700 leading-relaxed">
            SHEconomy is committed to ensuring digital accessibility for people with disabilities. We are continually improving the user experience for everyone and applying the relevant accessibility standards.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Accessibility Standards</h2>
          <p className="text-gray-700 leading-relaxed">
            We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA standards to ensure our platform is accessible to users with disabilities.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Accessibility Features</h2>
          <p className="text-gray-700 leading-relaxed mb-4">
            Our platform includes the following accessibility features:
          </p>
          <ul className="list-disc list-inside text-gray-700 space-y-2">
            <li>Keyboard navigation support</li>
            <li>Screen reader compatibility</li>
            <li>High contrast color options</li>
            <li>Resizable text and zoom functionality</li>
            <li>Alternative text for images</li>
            <li>Clear heading structure</li>
            <li>Focus indicators for interactive elements</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Known Issues</h2>
          <p className="text-gray-700 leading-relaxed">
            We are aware of some accessibility limitations and are actively working to address them. If you encounter any accessibility barriers, please let us know.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Feedback and Support</h2>
          <p className="text-gray-700 leading-relaxed mb-4">
            We welcome your feedback on the accessibility of SHEconomy. Please let us know if you encounter accessibility barriers:
          </p>
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Contact Us</h3>
            <ul className="space-y-2 text-gray-700">
              <li>
                <strong>Email:</strong>{" "}
                <a href="mailto:info@sheconomy.com" className="text-brand-600 hover:text-brand-700">
                  info@sheconomy.com
                </a>
              </li>
              <li>
                <strong>Phone:</strong>{" "}
                <a href="tel:+918448991181" className="text-brand-600 hover:text-brand-700">
                  +918448991181
                </a>
              </li>
              <li><strong>Response Time:</strong> We aim to respond within 2 business days</li>
            </ul>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Third-Party Services</h2>
          <p className="text-gray-700 leading-relaxed">
            Some content and functionality on our platform may be provided by third-party services. We encourage these providers to make their content accessible, but we cannot guarantee the accessibility of third-party content.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Ongoing Efforts</h2>
          <p className="text-gray-700 leading-relaxed">
            We are committed to ongoing accessibility improvements through regular testing, user feedback, and adherence to accessibility best practices in our development process.
          </p>
        </section>
      </div>
    </main>
  );
}
