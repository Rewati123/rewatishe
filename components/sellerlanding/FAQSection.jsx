import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "Is Sheconomy really zero commission?",
    answer: "Yes, absolutely! Sheconomy operates on a 0% commission model. You keep 100% of your earnings from every sale. There are no onboarding fees, no hidden charges, and no commissions deducted from your sales—ever.",
  },
  {
    question: "What is the Sheconomy community?",
    answer: "Every seller gets free access to the Sheconomy community—a supportive network of women entrepreneurs. You can chat with fellow sellers, share experiences, ask questions, find collaboration partners, and grow together. It's like having a support system that understands your journey.",
  },
  {
    question: "What learning opportunities are available?",
    answer: "We offer live classes, workshops, and sessions conducted by successful women entrepreneurs who share practical knowledge and real business experiences. Topics range from marketing and branding to pricing strategies and scaling your business.",
  },
  {
    question: "How does the co-work feature work?",
    answer: "The co-work section allows you to connect with like-minded business owners, exchange ideas, form partnerships, and collaborate on projects. Whether you need a supplier, want to cross-promote, or find a mentor—the co-work space makes it possible.",
  },
  {
    question: "How do I receive payments?",
    answer: "You integrate your own payment methods, so customers pay you directly. There's no middleman, no delays, and no commission cuts. You have instant access to your earnings.",
  },
  {
    question: "Who can join Sheconomy?",
    answer: "Sheconomy is exclusively for women entrepreneurs and women-led businesses. Whether you're a home-based seller, independent brand, or small business owner in fashion, beauty, wellness, handmade, food, or lifestyle categories—you're welcome here.",
  },
  {
    question: "How long does onboarding take?",
    answer: "Most sellers are live within 3-5 business days after completing the application. Our dedicated team guides you through every step of setting up your store.",
  },
  {
    question: "What kind of support do I get?",
    answer: "You get dedicated onboarding assistance, platform support, access to the seller community, and learning resources. Our team is here to help you succeed from day one.",
  },
];

const FAQSection = () => {
  return (
    <section className="py-12 sm:py-16 md:py-20">
      <div className="section-container">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8 sm:mb-10 md:mb-12">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">
              Frequently Asked <span className="gradient-text">Questions</span>
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base md:text-lg px-2">
              Everything you need to know about selling on Sheconomy
            </p>
          </div>
          
          <Accordion type="single" collapsible className="space-y-3 sm:space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`}
                className="card-elevated px-4 sm:px-6 border-none"
              >
                <AccordionTrigger className="text-left font-semibold text-sm sm:text-base hover:no-underline py-4 sm:py-5 touch-target">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-sm sm:text-base pb-4 sm:pb-5">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
