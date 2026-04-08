import { useState } from "react";
import { ArrowRight } from "lucide-react";

const CallToAction = () => {

const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollToForm = () => {
    document.getElementById("application-form")?.scrollIntoView({ behavior: "smooth" });
    setIsMobileMenuOpen(false);
  };
  return (
    <div className="w-full bg-[#F57C45] rounded-xl px-6 md:px-12 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      
      {/* Left Content */}
      <div>
        <h2 className="text-white text-2xl md:text-4xl font-bold mb-2">
          You Belong Here
        </h2>
        <p className="text-white/90 text-base md:text-lg max-w-xl">
          Take the first step towards building your dream business today.
        </p>
      </div>

      {/* Right Button */}
      <button
        className="flex items-center gap-2 border-2 border-white text-white px-6 py-3 rounded-full text-base md:text-lg font-semibold hover:bg-white hover:text-[#F57C45] transition-all duration-300" onClick={scrollToForm}
      >
        Join Sheconomy
        <ArrowRight size={20} />
      </button>
    </div>
  );
};

export default CallToAction;
