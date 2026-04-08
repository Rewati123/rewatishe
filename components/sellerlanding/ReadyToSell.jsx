// ReadyToSell.tsx
import { useState } from "react";
import { Button } from "@/components/ui/button"; // agar aapka custom button hai
import { useRouter } from "next/navigation";
const ReadyToSell = () => {
const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollToForm = () => {
    document.getElementById("application-form")?.scrollIntoView({ behavior: "smooth" });
    setIsMobileMenuOpen(false);
  };


  return (
    <section className="bg-pink-600 text-white py-12 px-6 flex flex-col md:flex-row items-center justify-between rounded-lg">
      {/* Text Section */}
      <div className="mb-6 md:mb-0">
        <h2 className="text-3xl font-bold">Ready to Start Selling?</h2>
        <p className="mt-2 text-lg font-medium">
          Join thousands of women entrepreneurs growing their businesses on Sheconomy.
        </p>
      </div>

      {/* Button Section */}
      <div>
        <Button className="border border-white text-white hover:bg-white hover:text-pink-600 transition-colors"   onClick={scrollToForm}>
          Create Your Store &rarr;
        </Button>
      </div>
    </section>
  );
};

export default ReadyToSell;
